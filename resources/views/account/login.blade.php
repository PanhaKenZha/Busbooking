<x-site-layout bare :title="__('ចូលគណនី')">
    <x-slot:head><style>@view-transition{navigation:auto}</style></x-slot:head>
    <x-auth-shell mode="login">
        <h1>{{ __('ស្វាគមន៍ការត្រឡប់មកវិញ') }}</h1>
        <p class="lead">{{ __('ចូលគណនី ដើម្បីកក់សំបុត្រ និងមើលដំណើររបស់អ្នក។') }}</p>
        <form method="post" action="{{ route('account.login.store') }}" class="auth-form" data-busy>
            @csrf
            <x-auth-field name="email" type="email" icon="mail" :label="__('អ៊ីមែល')" required autocomplete="email" :value="old('email')" autofocus />
            <x-auth-field name="password" type="password" icon="lock" :label="__('ពាក្យសម្ងាត់')" required autocomplete="current-password" reveal />
            <label class="toggle"><input type="checkbox" name="remember" value="1" checked><i aria-hidden="true"></i>{{ __('ចងចាំខ្ញុំលើឧបករណ៍នេះ') }}</label>
            <button type="submit" class="auth-submit">
                <span>{{ __('ចូលគណនី') }}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14 M13 6l6 6-6 6"/></svg>
            </button>
        </form>
        <p class="switch">{{ __('មិនទាន់មានគណនី?') }} <a href="{{ route('account.register') }}">{{ __('បង្កើតគណនី') }}</a></p>
    </x-auth-shell>
</x-site-layout>
