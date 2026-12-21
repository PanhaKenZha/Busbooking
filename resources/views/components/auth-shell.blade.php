@props(['mode' => 'login'])
@php
    $mainRoute = 'M70 92 C 100 128, 132 150, 176 150 S 252 170, 300 196';
    $northRoute = 'M176 150 C 214 118, 200 70, 236 34';
@endphp
<div class="auth-wrap">
    <section class="auth">
        <aside class="auth-show">
            <x-brand tone="dark" />
            <p class="show-eyebrow">{{ __('ធ្វើដំណើរទូទាំងកម្ពុជា ឡាវ និងវៀតណាម') }}</p>
            <h2>{{ __('ជ្រើសកៅអីក្នុង 3D។ បង់ប្រាក់ក្នុងពីរបីវិនាទី។') }}</h2>

            <div class="show-map">
                <svg viewBox="0 0 360 230" aria-hidden="true">
                    <defs>
                        <linearGradient id="routeInk" x1="0" x2="1">
                            <stop offset="0" stop-color="#7fa2ff"/>
                            <stop offset="1" stop-color="#ee5b00"/>
                        </linearGradient>
                    </defs>
                    <path class="route-base" d="{{ $mainRoute }}"/>
                    <path class="route-base" d="{{ $northRoute }}"/>
                    <path class="route-live" d="{{ $mainRoute }}" pathLength="1"/>
                    <path class="route-live north" d="{{ $northRoute }}" pathLength="1"/>
                    @foreach ([['REP', 70, 92, 'start'], ['PNH', 176, 150, 'end'], ['SGN', 300, 196, 'end'], ['VTE', 236, 34, 'start']] as [$code, $x, $y, $side])
                        <g class="stop" style="--d: {{ $loop->index * 0.35 + 0.6 }}s">
                            <circle class="pulse" cx="{{ $x }}" cy="{{ $y }}" r="6"/>
                            <circle class="dot" cx="{{ $x }}" cy="{{ $y }}" r="5"/>
                            <text x="{{ $side === 'start' ? $x + 12 : $x - 12 }}" y="{{ $y - 10 }}" text-anchor="{{ $side }}">{{ $code }}</text>
                        </g>
                    @endforeach
                    <g class="rider">
                        <rect x="-11" y="-6" width="22" height="12" rx="3.5"/>
                        <rect class="glass" x="-7" y="-3.5" width="11" height="4" rx="1"/>
                        <circle class="glass" cx="7.5" cy="-1.5" r="1.6"/>
                        <animateMotion dur="7s" begin="2.2s" repeatCount="indefinite" rotate="auto" path="{{ $mainRoute }}" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".45 0 .55 1"/>
                    </g>
                </svg>
                <div class="show-ticket">
                    <small>{{ config('nhatrip.brand') }} · {{ __('សំបុត្រអេឡិចត្រូនិក') }}</small>
                    <b>PNH <em>→</em> REP</b>
                    <span>07:00 · {{ __('កៅអី') }} 3</span>
                    <i aria-hidden="true"></i>
                </div>
            </div>

            <ul class="auth-perks">
                <li>{{ __('សំបុត្រទាំងអស់នៅកន្លែងតែមួយ') }}</li>
                <li>{{ __('បំពេញព័ត៌មានអ្នកដំណើរដោយស្វ័យប្រវត្តិ') }}</li>
                <li>{{ __('ប្រើគូប៉ុងបញ្ចុះតម្លៃពេលបង់ប្រាក់') }}</li>
            </ul>
        </aside>

        <div @class(['auth-card', 'has-error' => $errors->any()])>
            <nav class="auth-switch" data-mode="{{ $mode }}" aria-label="{{ __('គណនី') }}">
                <a href="{{ route('account.login') }}" @if ($mode === 'login') aria-current="page" @endif>{{ __('ចូលគណនី') }}</a>
                <a href="{{ route('account.register') }}" @if ($mode === 'register') aria-current="page" @endif>{{ __('បង្កើតគណនី') }}</a>
            </nav>
            {{ $slot }}
        </div>
    </section>
</div>
