<x-admin-layout>
    <div class="journey" aria-hidden="true">
        <svg viewBox="0 0 560 220" fill="none">
            <path d="M52 174C116 48 260 222 318 116S438 26 504 58" stroke="#ffdfac" stroke-width="2.5" stroke-dasharray="5 8" stroke-linecap="round"/>
            <g fill="#ffcd86" stroke="#fff" stroke-width="4">
                <circle cx="52" cy="174" r="8"/><circle cx="504" cy="58" r="8"/>
            </g>
            <g stroke="#ffcf87" stroke-width="10" opacity=".28">
                <circle cx="52" cy="174" r="15"/><circle cx="504" cy="58" r="15"/>
            </g>
            <g transform="translate(315 121) rotate(-19)">
                <circle r="24" fill="#fff"/>
                <path d="M-12 8v-17q0-5 12-5t12 5V8q0 3-3 3H-9q-3 0-3-3Z" fill="var(--accent)"/>
                <rect x="-9" y="-8" width="18" height="9" rx="2" fill="white"/>
                <circle cx="-7" cy="6" r="2" fill="white"/><circle cx="7" cy="6" r="2" fill="white"/>
                <path d="M-8 11v3m16-3v3" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>
            </g>
            <g fill="white" font-size="21" font-weight="600">
                <text x="84" y="194">{{ __('ភ្នំពេញ') }}</text><text x="504" y="107" text-anchor="middle">{{ __('សៀមរាប') }}</text>
            </g>
        </svg>
    </div>
    <form class="card login" action="{{ route('admin.login') }}" method="post">
        @csrf
        <div class="login-brand">
            <x-brand tone="light" />
            <x-language-switch class="login-language" />
        </div>
        <h1>{{ __('ចូលផ្ទាំងគ្រប់គ្រង') }}</h1>
        <p>{{ __('សូមប្រើគណនីបុគ្គលិករបស់អ្នកដើម្បីចូល។') }}</p>
        @if ($errors->any())
            <p class="error" role="alert">{{ $errors->first() }}</p>
        @endif
        <label for="staff-email">{{ __('អ៊ីមែល') }}</label>
        <div class="field">
            <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="2" y="4" width="20" height="16" rx="4"/><path d="m3 6 9 7 9-7"/></svg>
            <input id="staff-email" name="email" type="email" value="{{ old('email') }}" placeholder="name@company.com" autocomplete="username" required autofocus>
        </div>
        <label for="staff-password">{{ __('ពាក្យសម្ងាត់') }}</label>
        <div class="field">
            <svg aria-hidden="true" viewBox="0 0 24 24"><rect x="4" y="10" width="16" height="12" rx="3"/><path d="M7 10V7a5 5 0 0 1 10 0v3M12 15v2"/></svg>
            <input id="staff-password" name="password" type="password" placeholder="••••••••" autocomplete="current-password" required>
            <button type="button" class="reveal" aria-label="{{ __('បង្ហាញពាក្យសម្ងាត់') }}" aria-pressed="false" aria-controls="staff-password">
                <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M2 12Q12-4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3"/><path class="slash" d="M3 3l18 18"/></svg>
            </button>
        </div>
        <button class="sign-in">{{ __('ចូលប្រើប្រាស់') }} <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-7-7 7 7-7 7"/></svg></button>
        <a href="{{ route('home') }}">{{ __('ត្រឡប់ទៅគេហទំព័រ') }}</a>
    </form>
    <script>
        const reveal = document.querySelector('.reveal');
        const password = document.getElementById('staff-password');
        reveal.addEventListener('click', () => {
            const visible = password.type === 'password';
            password.type = visible ? 'text' : 'password';
            reveal.setAttribute('aria-pressed', String(visible));
        });
    </script>
</x-admin-layout>
