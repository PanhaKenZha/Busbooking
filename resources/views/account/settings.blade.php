<x-site-layout :title="__('ការកំណត់គណនី')">
    <header class="page-head">
        <div>
            <small>{{ __('គណនី') }}</small>
            <h1>{{ __('ការកំណត់គណនី') }}</h1>
        </div>
    </header>
    <div class="settings-grid">
        <form class="panel-card stack" method="post" action="{{ route('account.update') }}">
            @csrf @method('PUT')
            <h2>{{ __('ព័ត៌មានផ្ទាល់ខ្លួន') }}</h2>
            <p class="lead">{{ __('ប្រើសម្រាប់បំពេញព័ត៌មានអ្នកដំណើរពេលកក់។') }}</p>
            <label>{{ __('ឈ្មោះពេញ') }}<input name="name" required maxlength="100" value="{{ old('name', $user->name) }}"></label>
            @error('name')<p class="field-error">{{ $message }}</p>@enderror
            <label>{{ __('អ៊ីមែល') }}<input type="email" name="email" required value="{{ old('email', $user->email) }}"></label>
            @error('email')<p class="field-error">{{ $message }}</p>@enderror
            <label>{{ __('លេខទូរស័ព្ទ') }}<input type="tel" name="phone" pattern="\+?[0-9 ()\-]{8,20}" value="{{ old('phone', $user->phone) }}"></label>
            @error('phone')<p class="field-error">{{ $message }}</p>@enderror
            <button class="primary">{{ __('រក្សាទុក') }}</button>
        </form>
        <form class="panel-card stack" method="post" action="{{ route('account.password') }}">
            @csrf @method('PUT')
            <h2>{{ __('ប្ដូរពាក្យសម្ងាត់') }}</h2>
            <p class="lead">{{ __('ប្រើយ៉ាងហោចណាស់ ៨ តួអក្សរ។') }}</p>
            <label>{{ __('ពាក្យសម្ងាត់បច្ចុប្បន្ន') }}<input type="password" name="current_password" required autocomplete="current-password"></label>
            @error('current_password')<p class="field-error">{{ $message }}</p>@enderror
            <label>{{ __('ពាក្យសម្ងាត់ថ្មី') }}<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
            @error('password')<p class="field-error">{{ $message }}</p>@enderror
            <label>{{ __('បញ្ជាក់ពាក្យសម្ងាត់') }}<input type="password" name="password_confirmation" required minlength="8" autocomplete="new-password"></label>
            <button class="primary">{{ __('ប្ដូរពាក្យសម្ងាត់') }}</button>
        </form>
    </div>
</x-site-layout>
