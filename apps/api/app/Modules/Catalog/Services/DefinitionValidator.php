<?php

namespace App\Modules\Catalog\Services;

use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

final class DefinitionValidator
{
    private const KEY = '/^[a-z][a-z0-9_]{0,63}$/D';

    public function definition(array $fields): array
    {
        $data = Validator::make(['fields' => $fields], [
            'fields' => ['present','array','list','max:20'],
            'fields.*' => ['required','array:key,label,kind,required,options'],
            'fields.*.key' => ['required','string','regex:'.self::KEY,'distinct:strict','not_in:constructor,prototype,__proto__'],
            'fields.*.label' => ['required','string','max:160'],
            'fields.*.kind' => ['required',Rule::in(['text','integer','boolean','select'])],
            'fields.*.required' => ['required','boolean'],
            'fields.*.options' => ['sometimes','array','list','max:30'],
            'fields.*.options.*' => ['required','array:value,label'],
            'fields.*.options.*.value' => ['required','string','regex:'.self::KEY,'not_in:constructor,prototype,__proto__'],
            'fields.*.options.*.label' => ['required','string','max:160'],
        ])->validate();
        $normalized = [];
        foreach ($data['fields'] as $field) {
            $options = $field['options'] ?? [];
            if ($field['kind'] === 'select') {
                if (!$options || count(array_unique(array_column($options,'value'))) !== count($options)) {
                    throw ValidationException::withMessages(['fields' => ['Select fields require unique options.']]);
                }
            } elseif ($options) {
                throw ValidationException::withMessages(['fields' => ['Options are only allowed for select fields.']]);
            }
            $normalized[] = ['key'=>$field['key'],'label'=>$field['label'],'kind'=>$field['kind'],'required'=>(bool)$field['required'], ...($field['kind']==='select' ? ['options'=>$options] : [])];
        }
        return ['version'=>1,'fields'=>$normalized];
    }

    public function attributes(array $definition, array $values): array
    {
        $errors = [];
        $result = [];
        $fields = array_column($definition['fields'], null, 'key');
        foreach ($values as $key => $value) {
            if (!array_key_exists($key, $fields)) $errors['attributes'] = ['Unknown attribute.'];
        }
        foreach ($fields as $key => $field) {
            $value = $values[$key] ?? null;
            if ($value === null || (is_string($value) && trim($value) === '')) {
                if ($field['required']) $errors['attributes.'.$key] = ['Required attribute.'];
                $result[$key] = null;
                continue;
            }
            $valid = match ($field['kind']) {
                'text' => is_string($value) && mb_strlen($value) <= 1000,
                'integer' => is_int($value) && $value >= -2147483648 && $value <= 2147483647,
                'boolean' => is_bool($value),
                'select' => is_string($value) && in_array($value, array_column($field['options'],'value'), true),
                default => false,
            };
            if (!$valid) $errors['attributes.'.$key] = ['Invalid attribute value.'];
            else $result[$key] = $value;
        }
        if ($errors) throw ValidationException::withMessages($errors);
        return $result;
    }
}
