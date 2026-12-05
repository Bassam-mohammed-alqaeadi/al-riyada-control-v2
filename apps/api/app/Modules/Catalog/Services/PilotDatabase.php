<?php

namespace App\Modules\Catalog\Services;

use Illuminate\Support\Facades\DB;

final class PilotDatabase
{
    /** Catalog access stays inside the isolated pilot database until production enablement is approved. */
    public function require(): void
    {
        $expected = app()->environment('testing') ? 'al_riyada_control_test' : 'al_riyada_control_pilot';
        abort_unless(app()->environment('local', 'testing') && DB::connection()->getDriverName() === 'pgsql' &&
            DB::selectOne('select current_database() as name')->name === $expected, 404);
    }
}
