package com.mymoneyhub.dto;

/** Readiness of each automated connector, checked locally (no call to the bank or aggregator). */
public record ConnectionStatusDto(ConnectorStatus enableBanking, ConnectorStatus woob) {

    /**
     * @param ready   true when the connector can be used as configured
     * @param message what is missing or wrong, in French (shown as-is on the dashboard)
     */
    public record ConnectorStatus(boolean ready, String message) {
    }
}
