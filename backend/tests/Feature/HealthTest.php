<?php

test('health endpoint reports ok as described in the API contract', function () {
    $this->getJson('/api/health')
        ->assertOk()
        ->assertExactJson(['status' => 'ok']);
});
