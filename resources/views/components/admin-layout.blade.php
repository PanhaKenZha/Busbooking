@php($brand = config('nhatrip.brand'))
@php($user = auth()->user())
@php($groups = [
    __('ប្រតិបត្តិការ') => [
        'admin.tickets' => [__('សំបុត្រ'), 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14'],
        'panel.routes' => [__('ផ្លូវ និងតម្លៃ'), 'M7 6h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h11 M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M18 18l3 2-3 2'],
        'panel.coupons' => [__('គូប៉ុងបញ្ចុះតម្លៃ'), 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 7.5h.01'],
    ],
    __('បណ្ដាញ') => [
        'panel.countries' => [__('ប្រទេស'), 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2q-9 10 0 20 9-10 0-20'],
        'panel.locations' => [__('ទីតាំង និងស្ថានីយ'), 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'],
    ],
    __('ការកំណត់') => [
        'panel.payments' => [__('ការទូទាត់'), 'M3 5h18v14H3z M3 10h18 M6 15h4'],
        'panel.branding' => [__('រូបសញ្ញា និងពណ៌'), 'M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0'],
        'panel.account' => [__('គណនីរបស់ខ្ញុំ'), 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0'],
    ],
])
@php($current = collect($groups)->flatMap(fn (array $links, string $group): array => collect($links)->map(fn (array $link): array => [$group, $link[0]])->all())
    ->first(fn (array $place, string $route): bool => request()->routeIs($route.'*') || ($route === 'admin.tickets' && request()->is('admin'))))
<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width,initial-scale=1">
    <meta name="robots" content="noindex,nofollow">
    <title>{{ $current[1] ?? __('ចូលប្រព័ន្ធ') }} · {{ $brand }} · {{ __('ផ្ទាំងគ្រប់គ្រង') }}</title>
    <meta name="color-scheme" content="light dark">
    <script>document.documentElement.dataset.theme = localStorage.getItem('nhatrip-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');</script>
    <link rel="icon" type="image/png" href="{{ config('nhatrip.custom_logo') ? config('nhatrip.logo') : '/assets/nhatrip/favicon-64.png' }}">
    <link rel="stylesheet" href="{{ asset('admin.css') }}">
    @can('manage-tickets')
        <link rel="stylesheet" href="{{ asset('panel.css') }}">
        <script>if (localStorage.getItem('nhatrip-sidebar') === 'narrow') document.documentElement.classList.add('narrow')</script>
        <script type="module" src="{{ asset('site.js') }}"></script>
    @endcan
    <style>:root{--accent:{{ config('nhatrip.color') }};--navy:#03143b;--orange:#ee5b00}</style>
</head>
<body class="{{ $user?->can('manage-tickets') ? 'dashboard' : 'sign-in-page' }}">
@can('manage-tickets')
<aside id="sidebar">
    <div class="side-top">
        <a href="{{ route('admin.tickets') }}" class="brand" aria-label="{{ $brand }}"><x-brand tone="dark" /></a>
        <button type="button" class="collapse" aria-label="{{ __('បង្រួម ឬពង្រីកម៉ឺនុយ') }}" title="{{ __('បង្រួម ឬពង្រីកម៉ឺនុយ') }}"
            onclick="localStorage.setItem('nhatrip-sidebar',document.documentElement.classList.toggle('narrow')?'narrow':'wide')">
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>
        </button>
    </div>
    <nav aria-label="{{ __('ផ្ទាំងគ្រប់គ្រង') }}">
        @foreach ($groups as $group => $links)
            <small>{{ $group }}</small>
            @foreach ($links as $route => [$name, $path])
                <a href="{{ route($route) }}" title="{{ $name }}" @if(($current[1] ?? null) === $name) aria-current="page" @endif>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="{{ $path }}"/></svg><span>{{ $name }}</span>
                </a>
            @endforeach
        @endforeach
    </nav>
    <a class="side-site" href="{{ route('home') }}" target="_blank" rel="noopener" title="{{ __('មើលគេហទំព័រ') }}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7 M21 3l-9 9 M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/></svg>
        <span><b>{{ __('មើលគេហទំព័រ') }}</b><small>{{ parse_url(config('app.url'), PHP_URL_HOST) ?: 'nhatrip' }}</small></span>
    </a>
</aside>
<div class="scrim" onclick="document.body.classList.remove('expanded');document.querySelector('.menu').setAttribute('aria-expanded','false')"></div>
<header>
    <button class="menu" aria-controls="sidebar" aria-expanded="false" aria-label="{{ __('ម៉ឺនុយ') }}" onclick="this.setAttribute('aria-expanded',document.body.classList.toggle('expanded'))">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
    </button>
    <p class="crumbs"><span>{{ $current[0] ?? __('ផ្ទាំងគ្រប់គ្រង') }}</span><b>{{ $current[1] ?? '' }}</b></p>
    <div class="header-tools">
        <x-language-switch />
        <x-theme-toggle />
    </div>
    <details class="account-menu">
        <summary aria-label="{{ __('គណនី') }}">
            <span class="avatar" aria-hidden="true">{{ $user->initials() }}</span>
            <span class="who"><b>{{ $user->name }}</b><small>{{ __('អ្នកគ្រប់គ្រង') }}</small></span>
            <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </summary>
        <div class="menu-panel">
            <p><b>{{ $user->name }}</b><small>{{ $user->email }}</small></p>
            <a href="{{ route('panel.account') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0"/></svg>{{ __('គណនីរបស់ខ្ញុំ') }}</a>
            <a href="{{ route('panel.branding') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4"/></svg>{{ __('រូបសញ្ញា និងពណ៌') }}</a>
            <a href="{{ route('home') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 3h7v7 M21 3l-9 9 M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5"/></svg>{{ __('មើលគេហទំព័រ') }}</a>
            <form action="{{ route('admin.logout') }}" method="post">@csrf<button type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9"/></svg>{{ __('ចាកចេញ') }}</button></form>
        </div>
    </details>
</header>
@endcan
<main>
    @if ($errors->any() && $user?->can('manage-tickets'))
        <p class="error flash" role="alert"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 7v6 M12 17h.01"/></svg><span>{{ $errors->first() }}</span></p>
    @endif
    @if (session('notice'))
        <p class="notice flash" role="status"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M8 12l3 3 5-6"/></svg><span>{{ session('notice') }}</span><button type="button" class="dismiss" aria-label="{{ __('បិទ') }}" onclick="this.parentElement.remove()">×</button></p>
    @endif
    {{ $slot }}
</main>
</body>
</html>
