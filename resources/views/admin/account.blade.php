<x-admin-layout>
    <x-panel-head eyebrow="{{ __('ការកំណត់ · គណនី') }}" title="{{ __('គណនីរបស់ខ្ញុំ') }}" lead="{{ __('ព័ត៌មានចូលប្រព័ន្ធ និងពាក្យសម្ងាត់របស់អ្នក។') }}"
        icon="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0" />
    <section class="profile-banner card">
        <span class="avatar big" aria-hidden="true">{{ $user->initials() }}</span>
        <div><b>{{ $user->name }}</b><small>{{ $user->email }} · {{ __('អ្នកគ្រប់គ្រង') }}</small></div>
    </section>
    <div class="workspace even">
        <form class="card editor" method="post" action="{{ route('panel.account.update') }}">
            @csrf @method('PUT')
            <h2><span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0"/></svg></span><span>{{ __('ព័ត៌មានផ្ទាល់ខ្លួន') }}</span></h2>
            <label>{{ __('ឈ្មោះ') }}<input name="name" required maxlength="100" value="{{ old('name', $user->name) }}"></label>
            <label>{{ __('អ៊ីមែល') }}<input type="email" name="email" required value="{{ old('email', $user->email) }}"></label>
            <label>{{ __('លេខទូរស័ព្ទ') }}<input type="tel" name="phone" value="{{ old('phone', $user->phone) }}" placeholder="012 345 678"></label>
            <div class="form-actions"><button>{{ __('រក្សាទុក') }}</button></div>
        </form>
        <form class="card editor" method="post" action="{{ route('panel.account.password') }}">
            @csrf @method('PUT')
            <h2><span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M5 11h14v10H5z M8 11V7a4 4 0 0 1 8 0v4"/></svg></span><span>{{ __('ប្ដូរពាក្យសម្ងាត់') }}</span></h2>
            <label>{{ __('ពាក្យសម្ងាត់បច្ចុប្បន្ន') }}<input type="password" name="current_password" required autocomplete="current-password"></label>
            <label>{{ __('ពាក្យសម្ងាត់ថ្មី') }}<input type="password" name="password" required minlength="8" autocomplete="new-password"></label>
            <label>{{ __('បញ្ជាក់ពាក្យសម្ងាត់ថ្មី') }}<input type="password" name="password_confirmation" required minlength="8" autocomplete="new-password"></label>
            <div class="form-actions"><button>{{ __('ប្ដូរពាក្យសម្ងាត់') }}</button></div>
        </form>
    </div>
</x-admin-layout>
