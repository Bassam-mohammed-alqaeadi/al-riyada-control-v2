<?php

namespace Tests\Feature;

use Illuminate\Support\Facades\DB;
use RuntimeException;
use Tests\TestCase;

final class HealthTest extends TestCase
{
    public function test_liveness_does_not_need_the_database(): void
    {
        DB::shouldReceive('connection')->never();

        $this->getJson('/api/v1/health')
            ->assertOk()
            ->assertExactJson(['data' => ['status' => 'ok']]);
    }

    public function test_readiness_is_successful_when_database_responds(): void
    {
        DB::shouldReceive('connection->selectOne')->with('SELECT 1')->once()->andReturn((object) ['?column?' => 1]);

        $this->getJson('/api/v1/ready')
            ->assertOk()
            ->assertExactJson(['data' => ['status' => 'ready']]);
    }

    public function test_readiness_failure_does_not_leak_exception(): void
    {
        DB::shouldReceive('connection')->once()->andThrow(new RuntimeException('private database detail'));

        $this->getJson('/api/v1/ready')
            ->assertStatus(503)
            ->assertExactJson(['error' => ['code' => 'SERVICE_UNAVAILABLE', 'message' => 'Service unavailable']]);
    }
}
