package com.daoshi.watchfacestudio

import org.junit.Assert.*
import org.junit.Test
import com.daoshi.watchfacestudio.WatchConfigDelivery.State

class WatchConfigDeliveryTest {
    @Test fun transportSuccessIsNotApplication() {
        val delivery = WatchConfigDelivery()
        delivery.begin("first", 0)
        delivery.transportResult("first", true, 1)
        assertEquals(State.WAITING, delivery.snapshot(1))
        assertTrue(delivery.acknowledge("first", true, 2))
        assertEquals(State.APPLIED, delivery.snapshot(2))
        assertEquals(State.IDLE, delivery.snapshot(2 + WatchConfigDelivery.RESULT_VISIBLE_MS))
    }

    @Test fun expiredDuplicateAndSupersededAcknowledgmentsDoNotChangeState() {
        val delivery = WatchConfigDelivery()
        delivery.begin("older", 0)
        delivery.begin("current", 1)
        assertFalse(delivery.acknowledge("older", true, 2))
        assertFalse(delivery.acknowledge("", true, 3))
        delivery.transportResult("current", true, 4)
        assertFalse(delivery.acknowledge("current", true, 1 + WatchConfigDelivery.ACK_TIMEOUT_MS))
        assertEquals(State.TIMED_OUT, delivery.snapshot(1 + WatchConfigDelivery.ACK_TIMEOUT_MS))
        delivery.begin("next", 20_000)
        assertTrue(delivery.acknowledge("next", false, 20_002))
        assertFalse(delivery.acknowledge("next", true, 20_004))
        assertEquals(State.REJECTED, delivery.snapshot(20_005))
    }

    @Test fun transportFailureAndDisconnectDoNotLeaveAppliedStatus() {
        val delivery = WatchConfigDelivery()
        delivery.begin("first", 0)
        delivery.transportResult("first", false, 1)
        assertEquals(State.NOT_SENT, delivery.snapshot(2))
        assertFalse(delivery.acknowledge("first", true, 3))
        delivery.begin("second", 4)
        assertTrue(delivery.acknowledge("second", true, 5))
        delivery.transportResult("second", true, 6)
        assertEquals(State.APPLIED, delivery.snapshot(7))
        delivery.reset()
        assertEquals(State.IDLE, delivery.snapshot(8))
    }
}
