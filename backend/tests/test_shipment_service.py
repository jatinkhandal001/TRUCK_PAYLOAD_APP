import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ.setdefault("MONGO_URI", "mongodb://localhost:27017")

from bson import ObjectId
from fastapi import HTTPException

from app.models.shipment_model import ShipmentStatus
from app.services import shipment_service


class ShipmentStatusTests(unittest.TestCase):
    def setUp(self):
        self.shipment_id = str(ObjectId())
        self.truck_id = str(ObjectId())
        self.shipment = {
            "_id": ObjectId(self.shipment_id),
            "truck_id": self.truck_id,
            "weight_kg": 25,
            "status": ShipmentStatus.confirmed.value,
            "customer_id": str(ObjectId()),
        }
        self.truck = {
            "_id": ObjectId(self.truck_id),
            "driver_id": str(ObjectId()),
            "current_payload": 25,
            "capacity": 100,
        }

    def test_cancelling_from_status_endpoint_releases_reserved_capacity(self):
        updated = {**self.shipment, "status": ShipmentStatus.cancelled.value}
        with patch.object(shipment_service.shipment_repository, "get_shipment_by_id", return_value=self.shipment), \
             patch.object(shipment_service.truck_repository, "get_truck_by_id", return_value=self.truck), \
             patch.object(shipment_service.shipment_repository, "transition_shipment_status", return_value=updated), \
             patch.object(shipment_service.truck_repository, "adjust_payload", return_value={**self.truck, "current_payload": 0}) as release, \
             patch.object(shipment_service, "notify_user"), \
             patch.object(shipment_service, "shipment_serializer", return_value=updated):
            shipment_service.update_status(
                self.shipment_id,
                ShipmentStatus.cancelled,
                {"_id": ObjectId(), "role": "admin"},
            )

        release.assert_called_once_with(self.truck_id, -25)

    def test_delivery_releases_reserved_capacity(self):
        in_transit = {**self.shipment, "status": ShipmentStatus.in_transit.value}
        updated = {**in_transit, "status": ShipmentStatus.delivered.value}
        with patch.object(shipment_service.shipment_repository, "get_shipment_by_id", return_value=in_transit), \
             patch.object(shipment_service.truck_repository, "get_truck_by_id", return_value=self.truck), \
             patch.object(shipment_service.shipment_repository, "transition_shipment_status", return_value=updated), \
             patch.object(shipment_service.truck_repository, "adjust_payload", return_value={**self.truck, "current_payload": 0}) as release, \
             patch.object(shipment_service, "notify_user"), \
             patch.object(shipment_service, "shipment_serializer", return_value=updated):
            shipment_service.update_status(
                self.shipment_id,
                ShipmentStatus.delivered,
                {"_id": ObjectId(), "role": "admin"},
            )

        release.assert_called_once_with(self.truck_id, -25)

    def test_status_change_fails_when_reserved_capacity_cannot_be_released(self):
        pending_shipment = {**self.shipment, "status": ShipmentStatus.pending.value}
        updated = {**pending_shipment, "status": ShipmentStatus.rejected.value}
        with patch.object(shipment_service.shipment_repository, "get_shipment_by_id", return_value=pending_shipment), \
             patch.object(shipment_service.truck_repository, "get_truck_by_id", return_value=self.truck), \
             patch.object(shipment_service.shipment_repository, "transition_shipment_status", return_value=updated), \
             patch.object(shipment_service.truck_repository, "adjust_payload", return_value=None):
            with self.assertRaises(HTTPException) as error:
                shipment_service.update_status(
                    self.shipment_id,
                    ShipmentStatus.rejected,
                    {"_id": ObjectId(), "role": "admin"},
                )

        self.assertEqual(error.exception.status_code, 500)


if __name__ == "__main__":
    unittest.main()