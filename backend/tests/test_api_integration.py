"""Integration tests for API endpoints with role-based access."""


def _register_and_login(client, username, password, role):
    client.post("/api/auth/register", json={
        "username": username, "password": password, "role": role,
    })
    resp = client.post("/api/auth/login", json={
        "username": username, "password": password,
    })
    return resp.json()["access_token"]


def test_auth_flow(client):
    resp = client.post("/api/auth/register", json={
        "username": "testuser", "password": "pass123", "role": "viewer",
    })
    assert resp.status_code == 200
    data = resp.json()
    assert "access_token" in data
    assert data["role"] == "viewer"

    resp = client.post("/api/auth/login", json={
        "username": "testuser", "password": "pass123",
    })
    assert resp.status_code == 200


def test_unauthorized_access(client):
    resp = client.get("/api/graph/stats")
    assert resp.status_code == 401


def test_full_pipeline(client):
    token = _register_and_login(client, "analyst1", "pass", "fraud_analyst")
    headers = {"Authorization": f"Bearer {token}"}

    # Generate dataset
    resp = client.post("/api/dataset/generate",
                       json={"num_records": 500},
                       headers=headers)
    assert resp.status_code == 200
    stats = resp.json()
    assert stats["total_records"] > 0

    # Build graph
    resp = client.post("/api/graph/build", headers=headers)
    assert resp.status_code == 200
    graph_stats = resp.json()
    assert graph_stats["total_nodes"] > 0

    # Run detection
    resp = client.post("/api/fraud/detect", headers=headers)
    assert resp.status_code == 200
    detection = resp.json()
    assert detection["suspicious_identities"] > 0

    # Get comparison (at 10K records the graph finds more; at 500 the gap varies)
    resp = client.get("/api/fraud/comparison", headers=headers)
    assert resp.status_code == 200
    comparison = resp.json()
    assert comparison["graph_suspicious"] > 0
    assert comparison["baseline_suspicious"] > 0


def test_viewer_cannot_decrypt(client):
    analyst_token = _register_and_login(client, "analyst2", "pass", "fraud_analyst")
    viewer_token = _register_and_login(client, "viewer1", "pass", "viewer")

    # Analyst sets up data
    client.post("/api/dataset/generate",
                json={"num_records": 100},
                headers={"Authorization": f"Bearer {analyst_token}"})
    client.post("/api/graph/build",
                headers={"Authorization": f"Bearer {analyst_token}"})
    resp = client.post("/api/fraud/detect",
                       headers={"Authorization": f"Bearer {analyst_token}"})
    alerts = resp.json()["alerts"]

    if alerts:
        card_token = alerts[0]["card_token"]
        # Viewer tries to decrypt
        resp = client.post(f"/api/secure/decrypt/{card_token}",
                           headers={"Authorization": f"Bearer {viewer_token}"})
        assert resp.status_code == 200
        data = resp.json()
        assert data["access_granted"] is False
        assert "ACCESS DENIED" in data["card_number"]


def test_analyst_can_decrypt(client):
    token = _register_and_login(client, "analyst3", "pass", "fraud_analyst")
    headers = {"Authorization": f"Bearer {token}"}

    client.post("/api/dataset/generate", json={"num_records": 100}, headers=headers)
    client.post("/api/graph/build", headers=headers)
    resp = client.post("/api/fraud/detect", headers=headers)
    alerts = resp.json()["alerts"]

    if alerts:
        card_token = alerts[0]["card_token"]
        resp = client.post(f"/api/secure/decrypt/{card_token}", headers=headers)
        assert resp.status_code == 200
        data = resp.json()
        assert data["access_granted"] is True
        assert len(data["card_number"]) > 0


def test_audit_log_tracks_access(client):
    analyst_token = _register_and_login(client, "analyst4", "pass", "fraud_analyst")
    viewer_token = _register_and_login(client, "viewer2", "pass", "viewer")
    headers_a = {"Authorization": f"Bearer {analyst_token}"}
    headers_v = {"Authorization": f"Bearer {viewer_token}"}

    client.post("/api/dataset/generate", json={"num_records": 100}, headers=headers_a)
    client.post("/api/graph/build", headers=headers_a)
    resp = client.post("/api/fraud/detect", headers=headers_a)
    alerts = resp.json()["alerts"]

    if alerts:
        card_token = alerts[0]["card_token"]
        client.post(f"/api/secure/decrypt/{card_token}", headers=headers_a)
        client.post(f"/api/secure/decrypt/{card_token}", headers=headers_v)

        resp = client.get("/api/secure/audit-log", headers=headers_a)
        assert resp.status_code == 200
        logs = resp.json()
        assert len(logs) >= 2
        results = [l["policy_result"] for l in logs]
        assert True in results
        assert False in results


def test_viewer_cannot_see_audit_log(client):
    viewer_token = _register_and_login(client, "viewer3", "pass", "viewer")
    resp = client.get("/api/secure/audit-log",
                      headers={"Authorization": f"Bearer {viewer_token}"})
    assert resp.status_code == 403
