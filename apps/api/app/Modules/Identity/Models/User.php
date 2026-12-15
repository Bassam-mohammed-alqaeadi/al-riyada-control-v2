<?php

namespace App\Modules\Identity\Models;

use Illuminate\Foundation\Auth\User as Authenticatable;

final class User extends Authenticatable
{
    protected $fillable = ['name', 'email', 'password'];
    protected $hidden = ['password', 'remember_token', 'session_version'];

    protected function casts(): array
    {
        return ['active' => 'boolean', 'must_change_password' => 'boolean', 'session_version' => 'integer', 'preferences' => 'array', 'password' => 'hashed'];
    }
}
