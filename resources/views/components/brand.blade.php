@props(['tone' => 'dark'])
{{-- The logo: the NhaTrip wordmark in the version that reads on the background
     behind it (dark, light, or auto for the header that changes as you scroll),
     or an uploaded logo beside the brand name once staff change the branding. --}}
@if (config('nhatrip.custom_logo'))
    <span {{ $attributes->class('brand-lockup') }}><img class="mark" src="{{ config('nhatrip.logo') }}" alt="" width="34" height="34"><span>{{ config('nhatrip.brand') }}</span></span>
@else
    <span {{ $attributes->class(['brand-lockup', 'wordmark', 'tone-'.$tone]) }}>
        <img class="logo-mark" src="/assets/nhatrip/logo-mark.png" alt="" width="36" height="36">
        <img class="logo-full on-dark" src="/assets/nhatrip/logo-light.webp" alt="{{ config('nhatrip.brand') }}" width="158" height="32">
        <img class="logo-full on-light" src="/assets/nhatrip/logo.webp" alt="{{ config('nhatrip.brand') }}" width="158" height="32">
    </span>
@endif
