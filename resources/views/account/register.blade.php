<x-site-layout bare :title="__('បង្កើតគណនី')">
    <x-slot:head><style>@view-transition{navigation:auto}</style></x-slot:head>
    <x-auth-shell mode="register">
        <h1>{{ __('បង្កើតគណនី') }}</h1>
        <p class="lead">{{ __('គណនីមួយសម្រាប់កក់សំបុត្រ រក្សាទុកសំបុត្រទាំងអស់ និងបំពេញព័ត៌មានដោយស្វ័យប្រវត្តិ។') }}</p>
        <form method="post" action="{{ route('account.register.store') }}" class="auth-form" data-busy>
            @csrf
            <div class="pair">
                <div><x-auth-field name="name" icon="user" :label="__('ឈ្មោះពេញ')" required maxlength="100" autocomplete="name" :value="old('name')" autofocus /></div>
                <div><x-auth-field name="phone" type="tel" icon="phone" :label="__('លេខទូរស័ព្ទ')" required pattern="\+?[0-9 ()\-]{8,20}" inputmode="tel" autocomplete="tel" :value="old('phone')" /></div>
            </div>
            <x-auth-field name="email" type="email" icon="mail" :label="__('អ៊ីមែល')" required autocomplete="email" :value="old('email')" />
            <x-auth-field name="password" type="password" icon="lock" :label="__('ពាក្យសម្ងាត់')" required minlength="8" autocomplete="new-password" reveal />
            <div class="strength" data-strength data-labels="{{ json_encode([__('ខ្សោយ'), __('មធ្យម'), __('ល្អ'), __('រឹងមាំ')], JSON_UNESCAPED_UNICODE) }}" aria-live="polite">
                <i></i><i></i><i></i><i></i>
                <small>{{ __('ប្រើយ៉ាងហោចណាស់ ៨ តួអក្សរ។') }}</small>
            </div>
            <x-auth-field name="password_confirmation" type="password" icon="lock" :label="__('បញ្ជាក់ពាក្យសម្ងាត់')" required minlength="8" autocomplete="new-password" reveal />
            <button type="submit" class="auth-submit">
                <span>{{ __('បង្កើតគណនី') }}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14 M13 6l6 6-6 6"/></svg>
            </button>
        </form>
        <p class="switch">{{ __('មានគណនីរួចហើយ?') }} <a href="{{ route('account.login') }}">{{ __('ចូលគណនី') }}</a></p>
    </x-auth-shell>
</x-site-layout>
