@props(['title', 'bare' => false])
<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{ $title }} · {{ config('nhatrip.brand') }}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/booking.css">
<x-theme-head />
{{ $head ?? '' }}
<script type="module" src="/site.js"></script>
</head>
<body @class(['site-page', 'scrolled', 'auth-page' => $bare]) data-step="0">
@if ($bare)
<header class="auth-corner">
    <a href="{{ route('home') }}" class="auth-home"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M19 12H5 M11 18l-6-6 6-6"/></svg>{{ __('ត្រឡប់ទៅទំព័រដើម') }}</a>
    <div>
        <x-language-switch />
        <x-theme-toggle />
    </div>
</header>
@else
<header class="topbar">
    <a href="{{ route('home') }}" class="brand"><x-brand tone="auto" /></a>
    <nav class="links" aria-label="{{ __('ម៉ឺនុយ') }}">
        <a href="{{ route('home') }}#results">{{ __('ជើងរថយន្ត') }}</a>
        <a href="{{ route('home') }}#live">{{ __('ផែនទីផ្ទាល់') }}</a>
        @auth<a href="{{ route('account.trips') }}" @if(request()->routeIs('account.trips')) aria-current="page" @endif>{{ __('ដំណើររបស់ខ្ញុំ') }}</a>@endauth
    </nav>
    <x-language-switch class="top" />
    <x-theme-toggle />
    <x-account-menu />
</header>
@endif
<main class="site-main">
    @if (session('notice'))<p class="flash" role="status">{{ session('notice') }}</p>@endif
    {{ $slot }}
</main>
@unless ($bare)
<footer class="site-foot">
    <x-brand tone="dark" />
    <span>© {{ now()->year }} {{ config('nhatrip.brand') }} · {{ __('ធ្វើដំណើរទូទាំងកម្ពុជា ឡាវ និងវៀតណាម') }}</span>
</footer>
@endunless
</body>
</html>
