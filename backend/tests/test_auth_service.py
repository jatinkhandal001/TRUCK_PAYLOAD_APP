import os
import unittest
from copy import deepcopy
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("MONGO_URI", "mongodb://localhost:27017")

from bson import ObjectId
from fastapi import HTTPException
from pydantic import ValidationError

from app.models.auth_model import UserRole, UserRoleUpdate, UserUpdate
from app.services import auth_service


class FakeUserCollection:
    def __init__(self, users):
        self.users = {user["_id"]: deepcopy(user) for user in users}

    def find_one(self, query):
        for user in self.users.values():
            if all(self._matches(user, key, value) for key, value in query.items()):
                return deepcopy(user)
        return None

    def update_one(self, query, update):
        user = self.find_one(query)
        if not user:
            return SimpleNamespace(matched_count=0)
        self.users[user["_id"]].update(update["$set"])
        return SimpleNamespace(matched_count=1)

    def count_documents(self, query):
        return sum(1 for user in self.users.values() if all(self._matches(user, key, value) for key, value in query.items()))

    @staticmethod
    def _matches(user, key, value):
        if isinstance(value, dict) and "$ne" in value:
            return user.get(key) != value["$ne"]
        return user.get(key) == value


class AuthServiceTests(unittest.TestCase):
    def setUp(self):
        self.admin_id = ObjectId()
        self.user_id = ObjectId()
        self.users = FakeUserCollection([
            {"_id": self.admin_id, "email": "admin@example.com", "name": "Admin", "role": "admin", "is_active": True},
            {"_id": self.user_id, "email": "user@example.com", "name": "User", "role": "company_member", "is_active": True},
        ])
        self.actor = {"_id": self.admin_id, "role": "admin"}

    def test_generic_user_update_cannot_change_role(self):
        with self.assertRaises(ValidationError):
            UserUpdate.model_validate({"name": "User", "role": "admin"})

        self.assertEqual(self.users.users[self.user_id]["role"], "company_member")

    def test_role_change_is_audited(self):
        with patch.object(auth_service, "users_collection", self.users), patch.object(auth_service, "log_audit_event") as audit:
            result = auth_service.update_user_role(
                str(self.user_id),
                UserRoleUpdate(role=UserRole.driver),
                self.actor,
            )

        self.assertEqual(result["role"], UserRole.driver)
        audit.assert_called_once_with(
            actor_id=str(self.admin_id),
            action="user.role_changed",
            target_type="user",
            target_id=str(self.user_id),
            before={"role": "company_member"},
            after={"role": "driver"},
        )

    def test_last_active_admin_cannot_be_deactivated(self):
        with patch.object(auth_service, "users_collection", self.users):
            with self.assertRaises(HTTPException):
                auth_service.update_user(
                    str(self.admin_id),
                    UserUpdate(is_active=False),
                )

        self.assertTrue(self.users.users[self.admin_id]["is_active"])


if __name__ == "__main__":
    unittest.main()