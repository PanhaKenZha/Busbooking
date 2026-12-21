@props(['name', 'label', 'icon' => 'mail', 'reveal' => false])
@php
    $paths = [
        'mail' => 'M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z M3.5 6.5 12 13l8.5-6.5',
        'lock' => 'M6 10h12a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1z M8 10V7a4 4 0 0 1 8 0v3 M12 14v3',
        'user' => 'M20 21v-1.5A4.5 4.5 0 0 0 15.5 15h-7A4.5 4.5 0 0 0 4 19.5V21 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
        'phone' => 'M8 2h8a1.5 1.5 0 0 1 1.5 1.5v17A1.5 1.5 0 0 1 16 22H8a1.5 1.5 0 0 1-1.5-1.5v-17A1.5 1.5 0 0 1 8 2z M11 18.5h2',
    ];
@endphp
<label @class(['field', 'invalid' => $errors->has($name)])>
    <svg class="field-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="{{ $paths[$icon] }}"/></svg>
    <input name="{{ $name }}" placeholder=" " @error($name) aria-invalid="true" @enderror {{ $attributes }}>
    <span>{{ $label }}</span>
    @if ($reveal)
        <button type="button" class="peek" data-reveal aria-pressed="false" aria-label="{{ __('បង្ហាញពាក្យសម្ងាត់') }}">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path class="eye" d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/><path class="slash" d="M4 4l16 16"/></svg>
        </button>
    @endif
</label>
@error($name)<p class="field-error" role="alert">{{ $message }}</p>@enderror
