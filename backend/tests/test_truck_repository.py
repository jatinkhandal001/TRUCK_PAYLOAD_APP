import os
import threading
import unittest
from copy import deepcopy
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("MONGO_URI", "mongodb://localhost:27017")

from bson import ObjectId

from app.repositories import truck_repository


class ThreadSafeTruckCollection:
    def __init__(self, document):
        self.document = deepcopy(document)
        self.lock = threading.Lock()

    def update_one(self, query, update):
        with self.lock:
            if query.get("_id") != self.document["_id"]:
                return SimpleNamespace(modified_count=0)

            current_payload = self.document.get("current_payload", 0)
            payload_query = query.get("current_payload")
            if payload_query and current_payload < payload_query["$gte"]:
                return SimpleNamespace(modified_count=0)

            expression = query.get("$expr")
            if expression:
                requested_weight = expression["$lte"][0]["$add"][1]
                if current_payload + requested_weight > self.document["capacity"]:
                    return SimpleNamespace(modified_count=0)

            self.document["current_payload"] = current_payload + update["$inc"]["current_payload"]
            return SimpleNamespace(modified_count=1)

    def find_one(self, query):
        if query.get("_id") != self.document["_id"]:
            return None
        with self.lock:
            return deepcopy(self.document)


class TruckRepositoryTests(unittest.TestCase):
    def setUp(self):
        self.collection = ThreadSafeTruckCollection({
            "_id": ObjectId(),
            "capacity": 100,
            "current_payload": 0,
        })
        self.truck_id = str(self.collection.document["_id"])

    def test_concurrent_reservations_never_oversubscribe_capacity(self):
        barrier = threading.Barrier(20)

        def reserve():
            barrier.wait()
            return truck_repository.reserve_payload(self.truck_id, 10) is not None

        with patch.object(truck_repository, "trucks_collection", self.collection):
            results = []
            threads = [threading.Thread(target=lambda: results.append(reserve())) for _ in range(20)]
            for thread in threads:
                thread.start()
            for thread in threads:
                thread.join()

        self.assertEqual(sum(results), 10)
        self.assertEqual(self.collection.document["current_payload"], 100)
        self.assertLessEqual(
            self.collection.document["current_payload"],
            self.collection.document["capacity"],
        )

    def test_negative_adjustment_cannot_make_payload_negative(self):
        self.collection.document["current_payload"] = 20

        with patch.object(truck_repository, "trucks_collection", self.collection):
            released = truck_repository.adjust_payload(self.truck_id, -20)
            duplicate_release = truck_repository.adjust_payload(self.truck_id, -20)

        self.assertIsNotNone(released)
        self.assertIsNone(duplicate_release)
        self.assertEqual(self.collection.document["current_payload"], 0)

    def test_release_larger_than_payload_is_rejected(self):
        self.collection.document["current_payload"] = 5

        with patch.object(truck_repository, "trucks_collection", self.collection):
            result = truck_repository.adjust_payload(self.truck_id, -6)

        self.assertIsNone(result)
        self.assertEqual(self.collection.document["current_payload"], 5)


if __name__ == "__main__":
    unittest.main()