import os
import unittest
from unittest.mock import patch

os.environ.setdefault("MONGO_URI", "mongodb://localhost:27017")

from fastapi import HTTPException

from app.models.auth_model import LoginRequest
from app.services import auth_service


class LoginLockoutTests(unittest.TestCase):
    def setUp(self):
        auth_service._FAILED_LOGINS.clear()

    def test_account_locks_after_repeated_failures(self):
        payload = LoginRequest(email="x@example.com", password="wrong-password")
        with patch.object(auth_service.users_collection, "find_one", return_value=None):
            for _ in range(auth_service.MAX_FAILED_LOGINS):
                with self.assertRaises(HTTPException) as error:
                    auth_service.login(payload)
                self.assertEqual(error.exception.status_code, 401)
            with self.assertRaises(HTTPException) as error:
                auth_service.login(payload)
        self.assertEqual(error.exception.status_code, 429)

    def test_old_failures_expire(self):
        auth_service._FAILED_LOGINS["x@example.com"] = [0.0] * 10
        self.assertEqual(auth_service._recent_failures("x@example.com"), [])


if __name__ == "__main__":
    unittest.main()
