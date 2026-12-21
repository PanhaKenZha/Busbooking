@use('App\Place')
@use('App\PaymentMethod')
@php($query = array_filter(['from' => $from, 'to' => $to, 'day' => $day, 'vehicle' => $filters['vehicle'] ?? null, 'period' => $filters['period'] ?? null, 'sort' => $filters['sort'] ?? null]))
@php($countries = collect($cities)->keys()->groupBy(fn (string $city): string => config('nhatrip.abroad')[$city] ?? 'កម្ពុជា'))
@php($travelDay = \Carbon\CarbonImmutable::parse($day))
<!doctype html>
<html lang="{{ app()->getLocale() }}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{{ config('nhatrip.brand') }} · {{ __('កក់សំបុត្ររថយន្តក្រុង និងមីនីវ៉ាន់ក្នុងកម្ពុជា ទៅឡាវ និងវៀតណាម') }}</title>
<meta name="description" content="{{ __('កក់សំបុត្ររថយន្តក្រុង គ្រែគេង និងមីនីវ៉ាន់ ជ្រើសកន្លែងក្នុង 3D ហើយតាមដានរថយន្តលើផែនទីផ្ទាល់។') }}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/booking.css">
<x-theme-head />
<link rel="stylesheet" href="/leaflet/leaflet.css">
<script src="/leaflet/leaflet.js" defer></script>
<script>window.NhaTrip = {phrases: @json((object) app('translator')->getLoader()->load(app()->getLocale(), '*', '*')), rielPerDollar: {{ config('nhatrip.riel_per_dollar') }}, user: @json(auth()->user()?->only(['name', 'email', 'phone'])), couponUrl: @json(route('coupons.quote'))};</script>
<script type="module" src="/site.js"></script>
<script type="importmap">{"imports":{"three":"/three/three.module.min.js"}}</script>
<script type="module" src="/booking.js"></script>
<script type="module" src="/live-map.js"></script>
<script type="module" src="/tilt.js"></script>
</head>
<body data-step="0" data-vehicle="sleeper">
<canvas id="coach" aria-hidden="true"></canvas>
<button id="previewCabin" type="button">{{ __('ទស្សនាខាងក្នុង · 3D') }}</button>
<button id="centerView" type="button" hidden>{{ __('ត្រឡប់ទៅកន្លែងដើម') }}</button>
<nav id="demoRooms" hidden aria-label="{{ __('មើលគំរូគ្រែគេង') }}">
    <button data-room="single">{{ __('គ្រែឯកត្តជន') }}</button>
    <button data-room="double">{{ __('គ្រែពីរនាក់') }}</button>
    <button data-room="bus">{{ __('ឡានក្រុង') }}</button>
    <button data-room="van">{{ __('មីនីវ៉ាន់') }}</button>
    <a href="/?vehicle=sleeper#results">{{ __('ជ្រើសជើងរថយន្ត') }}</a>
</nav>
<div id="labels"></div>
<div id="seatTip" role="status" hidden></div>
<div id="walkStops"></div>
<div id="walkGuide" aria-live="polite">
    <span id="viewingBed"></span>
    <span class="at-bed">{{ __('អូសឡើង ឬរំកិលកង់ម៉ៅស៍ ដើម្បីដើរតាមច្រក') }}</span>
    <span class="in-aisle">{{ __('រំកិលដើម្បីដើរ · ចុចលេខដើម្បីចូលមើល') }}</span>
</div>

<header class="topbar">
    <a href="/" class="brand"><x-brand tone="auto" /></a>
    <nav class="links" aria-label="{{ __('ម៉ឺនុយ') }}">
        <a href="#results">{{ __('ជើងរថយន្ត') }}</a>
        <a href="#live">{{ __('ផែនទីផ្ទាល់') }}</a>
        <a href="#fleet">{{ __('ប្រភេទរថយន្ត') }}</a>
        <a href="#help">{{ __('ជំនួយ') }}</a>
    </nav>
    <x-language-switch class="top" />
    <x-theme-toggle />
    <x-account-menu />
    <ol class="steps" aria-label="{{ __('ដំណាក់កាលកក់') }}">
        <li><i>1</i><span>{{ __('ជើងរថយន្ត') }}</span></li>
        <li><i>2</i><span>{{ __('ជ្រើសកន្លែង') }}</span></li>
        <li><i>3</i><span>{{ __('មើលកន្លែង') }}</span></li>
        <li><i>4</i><span>{{ __('ព័ត៌មាន') }}</span></li>
    </ol>
    <button id="back" hidden>{{ __('ត្រឡប់ក្រោយ') }}</button>
</header>

<main>
<section id="departures">
    <div class="hero">
        <small>{{ str_replace('NhaTrip',config('nhatrip.brand'),__('NhaTrip · ធ្វើដំណើរទូទាំងកម្ពុជា ទៅឡាវ និងវៀតណាម')) }}</small>
        <h1>{!! __('កក់សំបុត្ររថយន្ត<br>ទៅគ្រប់ទិសទី') !!}</h1>
        <p class="facts">
            <span>{!! __(':count ទីក្រុង', ['count' => '<b>'.$network['cities'].'</b>']) !!}</span>
            <span>{!! __(':count ខ្សែផ្លូវ', ['count' => '<b>'.$network['routes'].'</b>']) !!}</span>
            <span>{!! __(':count ជើងរៀងរាល់ថ្ងៃ', ['count' => '<b>'.$network['departures'].'</b>']) !!}</span>
            <span>{{ __('កម្ពុជា · ឡាវ · វៀតណាម') }}</span>
        </p>
        <nav class="models" aria-label="{{ __('មើលរថយន្ត 3D') }}">
            <button type="button" data-turn="-1" aria-label="{{ __('រថយន្តមុន') }}">‹</button>
            <p aria-live="polite">
                @foreach(\App\VehicleType::cases() as $type)
                    <span data-model="{{ $type->value }}" @unless($loop->first) hidden @endunless>
                        <b>{{ $type->label() }}</b>
                        <small>{!! __(':count :noun', ['count' => $type->capacity(), 'noun' => e($type->seatNoun())]) !!} · {{ __('អូសដើម្បីបង្វិល') }}</small>
                    </span>
                @endforeach
                <i aria-hidden="true">@foreach(\App\VehicleType::cases() as $type)<em data-dot="{{ $type->value }}" @class(['on' => $loop->first])></em>@endforeach</i>
            </p>
            <button type="button" data-turn="1" aria-label="{{ __('រថយន្តបន្ទាប់') }}">›</button>
        </nav>
        <form class="search" action="/#results">
            <label>{{ __('ចេញពី') }}
                <select name="from">
                    @foreach($countries as $country => $group)
                        <optgroup label="{{ __($country) }}">
                            @foreach($group as $city)
                                <option value="{{ $city }}" @selected($from === $city)>{{ Place::name($city) }} · {{ Place::otherName($city) }}</option>
                            @endforeach
                        </optgroup>
                    @endforeach
                </select>
            </label>
            <button type="button" id="swap" aria-label="{{ __('ប្ដូរទិសដៅ') }}" title="{{ __('ប្ដូរទិសដៅ') }}">⇄</button>
            <label>{{ __('ទៅកាន់') }}
                <select name="to">
                    <option value="">{{ __('គ្រប់ទិសដៅ') }}</option>
                    @foreach($countries as $country => $group)
                        <optgroup label="{{ __($country) }}">
                            @foreach($group as $city)
                                <option value="{{ $city }}" @selected($to === $city)>{{ Place::name($city) }} · {{ Place::otherName($city) }}</option>
                            @endforeach
                        </optgroup>
                    @endforeach
                </select>
            </label>
            <label>{{ __('ថ្ងៃចេញដំណើរ') }}
                <input type="date" required name="day" min="{{ today()->toDateString() }}" value="{{ $day }}">
            </label>
            <button class="primary">{{ __('ស្វែងរក') }}</button>
        </form>
        <nav class="popular" aria-label="{{ __('ខ្សែផ្លូវពេញនិយម') }}">
            <span>{{ __('ពេញនិយម៖') }}</span>
            @foreach($popular as [$origin, $destination])
                <a href="/?{{ Arr::query(['from' => $origin, 'to' => $destination, 'day' => $day]) }}#results" @if($origin === $from && $destination === $to) aria-current="true" @endif>{{ Place::route($origin, $destination) }}</a>
            @endforeach
        </nav>
    </div>

    <div class="results" id="results">
        <ul class="promises">
            <li><i aria-hidden="true">✓</i><b>{{ __('បញ្ជាក់ភ្លាមៗ') }}</b><span>{{ __('ទទួលសំបុត្រអេឡិចត្រូនិចភ្លាម') }}</span></li>
            <li><i aria-hidden="true">៛</i><b>{{ __('បង់ពេលឡើងរថយន្ត') }}</b><span>{{ __('គ្មានកាតឥណទាន គ្មានថ្លៃលាក់') }}</span></li>
            <li><i aria-hidden="true">3D</i><b>{{ __('ជ្រើសកន្លែងក្នុង 3D') }}</b><span>{{ __('មើលកន្លែងពិតមុនកក់') }}</span></li>
            <li><i aria-hidden="true">⇆</i><b>{{ __('ឆ្លងទៅឡាវ និងវៀតណាម') }}</b><span>{{ __('ជួយឆ្លងព្រំដែនរហូតដល់គោលដៅ') }}</span></li>
        </ul>
        <div class="heading">
            <div>
                <h2>{{ Place::name($from) }} <span>→</span> {{ $to ? Place::name($to) : __('គ្រប់ទិសដៅ') }}</h2>
                <p>
                    {{ $travelDay->translatedFormat('l') }} {{ $travelDay->format('d/m/Y') }}
                    · {!! __(':count ជើង', ['count' => '<b>'.$stats['departures'].'</b>']) !!}
                    · {!! __('រថយន្ត :count គ្រឿង (:types ប្រភេទ)', ['count' => '<b>'.$stats['departures'].'</b>', 'types' => $stats['vehicles']]) !!}
                    · {!! __('ទំនេរ :free/:seats កន្លែង', ['free' => '<b>'.$stats['free'].'</b>', 'seats' => $stats['seats']]) !!}
                </p>
            </div>
            <form class="sort" action="/#results">
                @foreach(array_diff_key($query, ['sort' => 1]) as $name => $value)
                    <input type="hidden" name="{{ $name }}" value="{{ $value }}">
                @endforeach
                <label>{{ __('តម្រៀបតាម') }}
                    <select name="sort" id="sort">
                        @foreach(['time' => 'ម៉ោងចេញ', 'price' => 'តម្លៃថោកបំផុត', 'duration' => 'រយៈពេលខ្លីបំផុត'] as $value => $label)
                            <option value="{{ $value }}" @selected(($filters['sort'] ?? 'time') === $value)>{{ __($label) }}</option>
                        @endforeach
                    </select>
                </label>
                <noscript><button>{{ __('តម្រៀប') }}</button></noscript>
            </form>
        </div>

        <nav class="dates" aria-label="{{ __('ជ្រើសរើសថ្ងៃ') }}">
            @foreach($dates as $date)
                <a href="/?{{ Arr::query([...$query, 'day' => $date['date']]) }}#results" @if($date['date'] === $day) aria-current="date" @endif>
                    <span>{{ $date['weekday'] }}</span>
                    <b>{{ $date['label'] }}</b>
                    <em>{{ $date['cheapest'] ? __('ពី :fare ៛', ['fare' => number_format($date['cheapest'])]) : __('អស់ជើង') }}</em>
                </a>
            @endforeach
        </nav>

        <div class="toolbar">
            <nav class="chips" aria-label="{{ __('ប្រភេទរថយន្ត') }}">
                <a href="/?{{ Arr::query(array_diff_key($query, ['vehicle' => 1])) }}#results" @if(empty($filters['vehicle'])) aria-current="true" @endif>{{ __('ទាំងអស់') }} <span>{{ $vehicleCounts->sum() }}</span></a>
                @foreach(\App\VehicleType::cases() as $type)
                    <a href="/?{{ Arr::query([...$query, 'vehicle' => $type->value]) }}#results" @if(($filters['vehicle'] ?? null) === $type->value) aria-current="true" @endif>
                        {{ $type->label() }} <span>{{ $vehicleCounts->get($type->value, 0) }}</span>
                    </a>
                @endforeach
            </nav>
            <nav class="chips" aria-label="{{ __('ម៉ោងចេញដំណើរ') }}">
                @foreach(\App\Models\Trip::PERIODS as $key => [$label, $hour])
                    @php($active = ($filters['period'] ?? null) === $key)
                    <a href="/?{{ Arr::query($active ? array_diff_key($query, ['period' => 1]) : [...$query, 'period' => $key]) }}#results" @if($active) aria-current="true" @endif>
                        {{ __($label) }} <span>{{ $periodCounts->get($key, 0) }}</span>
                    </a>
                @endforeach
            </nav>
        </div>

        <div class="list">
        @forelse($trips as $trip)
            @php($taken = $reserved->get($trip->code, collect()))
            @php($capacity = $trip->vehicle->capacity())
            @php($left = $capacity - $taken->count())
            @php($arrival = $trip->arrivalOn($day))
            @php($country = Place::country($trip->destination) ?? Place::country($trip->origin))
            <article class="ride" data-vehicle="{{ $trip->vehicle->value }}">
                <figure class="ride-art" aria-hidden="true"><img src="/assets/nhatrip/fleet-{{ $trip->vehicle->value }}.webp" alt="" width="520" loading="lazy"></figure>
                <div class="when">
                    <div class="times">
                        <b>{{ $trip->time() }}</b>
                        <span class="leg">{{ $trip->durationLabel() }}</span>
                        <b>{{ $arrival->format('H:i') }}@if($days = $trip->daysLaterOn($day))<sup>+{{ $days }}</sup>@endif</b>
                    </div>
                    <div class="stops">
                        <span><i class="dot"></i>{{ Place::name($trip->origin) }} · {{ Place::terminal($trip->origin) }}</span>
                        <span><i class="dot end"></i>{{ Place::name($trip->destination) }} · {{ Place::terminal($trip->destination) }}</span>
                    </div>
                </div>
                <div class="what">
                    <span class="kind">{{ $trip->vehicle->label() }}</span>
                    @if($country)
                        <span class="crossing" title="{{ __('ត្រូវការលិខិតឆ្លងដែន · តម្លៃរួមសេវាឆ្លងព្រំដែន') }}">{{ __('ឆ្លងព្រំដែន · :country', ['country' => $country]) }}</span>
                    @endif
                    <ul class="perks">
                        @foreach($trip->vehicle->amenities() as $amenity)
                            <li>{{ $amenity }}</li>
                        @endforeach
                    </ul>
                    <code>{{ $trip->code }}</code>
                </div>
                <div class="seats @if($left <= 5) few @endif">
                    <span>{!! __('នៅសល់ :left/:capacity :noun', ['left' => '<b>'.$left.'</b>', 'capacity' => $capacity, 'noun' => e($trip->vehicle->seatNoun())]) !!}</span>
                    <i class="bar" style="--fill: {{ round($left / $capacity * 100) }}%"></i>
                </div>
                <div class="price">
                    <strong>{{ number_format($trip->fare) }} ៛</strong>
                    <span>{{ __('≈ $:amount / នាក់', ['amount' => $trip->dollars()]) }}</span>
                    <button class="trip primary"
                        data-code="{{ $trip->code }}"
                        data-fare="{{ $trip->fare }}"
                        data-vehicle="{{ $trip->vehicle->value }}"
                        data-vehicle-label="{{ $trip->vehicle->label() }}"
                        data-capacity="{{ $capacity }}"
                        data-reserved="{{ $taken->toJson() }}"
                        data-route="{{ Place::route($trip->origin, $trip->destination) }}"
                        data-when="{{ $trip->time() }} · {{ $travelDay->format('d/m/Y') }}"
                        @disabled($left <= 0)>{{ $left > 0 ? __('ជ្រើសរើស:noun', ['noun' => $trip->vehicle->seatNoun()]) : __('អស់កន្លែងហើយ') }}</button>
                </div>
            </article>
        @empty
            <div class="empty">
                <h3>{{ __('មិនមានជើងរថយន្តសម្រាប់ការស្វែងរកនេះទេ') }}</h3>
                <p>{{ __('សូមសាកល្បងថ្ងៃផ្សេង ប្រភេទរថយន្តផ្សេង ឬខ្សែផ្លូវពេញនិយមខាងលើ។') }}</p>
                <a class="primary" href="/?{{ Arr::query(['from' => $from, 'to' => $to, 'day' => $day]) }}#results">{{ __('សម្អាតតម្រង') }}</a>
            </div>
        @endforelse
        </div>

        <section id="live" class="live" data-from="{{ $from }}" data-to="{{ $to }}">
            <div class="heading">
                <div>
                    <h2>{{ __('រថយន្តកំពុងធ្វើដំណើរ') }} <em class="on-air">{{ __('ផ្ទាល់') }}</em></h2>
                    <p>{{ __('ទីតាំងប៉ាន់ស្មានតាមម៉ោងចេញ និងរយៈពេលធ្វើដំណើរ · ធ្វើបច្ចុប្បន្នភាពរៀងរាល់នាទី') }} <span id="liveUpdated"></span></p>
                </div>
            </div>
            <div class="live-body">
                <div id="liveMap" class="live-map" role="region" aria-label="{{ __('ផែនទីរថយន្តកំពុងធ្វើដំណើរ') }}" tabindex="0"></div>
                <ol id="liveList" class="live-list" aria-live="polite"></ol>
            </div>
        </section>

        <section id="fleet" class="fleet">
            <h2>{{ __('ប្រភេទរថយន្តរបស់យើង') }}</h2>
            <div>
                @foreach(\App\VehicleType::cases() as $type)
                    <article>
                        <img class="fleet-art" src="/assets/nhatrip/fleet-{{ $type->value }}.webp" alt="" width="520" loading="lazy">
                        <h3>{{ $type->label() }}</h3>
                        <p>{!! __(':count :noun', ['count' => '<b>'.$type->capacity().'</b>', 'noun' => e($type->seatNoun())]) !!}</p>
                        <ul class="perks">
                            @foreach($type->amenities() as $amenity)
                                <li>{{ $amenity }}</li>
                            @endforeach
                        </ul>
                    </article>
                @endforeach
            </div>
        </section>

        <footer id="help" class="site">
            <div class="footer-top">
                <div class="about">
                    <a href="/" class="brand"><x-brand tone="dark" /></a>
                    <p>{{ __('សំបុត្រត្រូវបានបញ្ជាក់ភ្លាមៗ។ បង់ប្រាក់នៅពេលឡើងរថយន្ត។ សូមមកដល់ស្ថានីយមុនម៉ោងចេញ ៣០ នាទី ហើយបង្ហាញលេខកូដកក់។') }}</p>
                    <p class="passport">{{ __('ធ្វើដំណើរទៅឡាវ ឬវៀតណាម៖ សូមយកលិខិតឆ្លងដែនដែលនៅសុពលភាពយ៉ាងហោចណាស់ ៦ ខែ។') }}</p>
                    <x-language-switch />
                </div>
                <nav aria-label="{{ __('ខ្សែផ្លូវពេញនិយម') }}">
                    <h3>{{ __('ខ្សែផ្លូវពេញនិយម') }}</h3>
                    @foreach($popular as [$origin, $destination])
                        <a href="/?{{ Arr::query(['from' => $origin, 'to' => $destination]) }}#results">{{ Place::route($origin, $destination) }}</a>
                    @endforeach
                </nav>
                <nav aria-label="{{ __('ទៅប្រទេសជិតខាង') }}">
                    <h3>{{ __('ទៅប្រទេសជិតខាង') }}</h3>
                    @foreach(config('nhatrip.abroad') as $city => $country)
                        <a href="/?{{ Arr::query(['from' => $city === 'ហាទៀង' ? 'កំពត' : 'ភ្នំពេញ', 'to' => $city]) }}#results">{{ Place::name($city) }} · {{ __($country) }}</a>
                    @endforeach
                </nav>
                <nav aria-label="{{ __('ជំនួយ') }}">
                    <h3>{{ __('ជំនួយ') }}</h3>
                    <a href="#results">{{ __('របៀបកក់សំបុត្រ') }}</a>
                    <a href="#live">{{ __('តាមដានរថយន្តលើផែនទី') }}</a>
                    <a href="#fleet">{{ __('ប្រភេទរថយន្ត និងសេវាកម្ម') }}</a>
                    <a href="/?cabin=single">{{ __('មើលគ្រែគេងក្នុង 3D') }}</a>
                </nav>
            </div>
            <section class="partners" aria-labelledby="partnersTitle">
                <h3 id="partnersTitle">{{ __('ដៃគូទូទាត់') }} <small>{{ __('បង់ពេលឡើងរថយន្តតាមរយៈ') }}</small></h3>
                <ul>
                    @foreach(config('nhatrip.enabled_partners') as [$name, $kind, $logo])
                        <li title="{{ __($name) }}"><img src="/partners/{{ $logo }}" alt="{{ __($name) }}" height="34" loading="lazy"><small>{{ __($kind) }}</small></li>
                    @endforeach
                </ul>
            </section>
            <div class="footer-bottom">
                <span>© {{ now()->year }} {{ config('nhatrip.brand') }} · {{ __('ធ្វើដំណើរទូទាំងកម្ពុជា ឡាវ និងវៀតណាម') }}</span>
                <span>{{ __('តម្លៃគិតជារៀល · ប្រហែលជាដុល្លារ') }}</span>
            </div>
        </footer>
    </div>
</section>

<section id="map" hidden>
    <div class="legend">
        <span class="free">{{ __('ទំនេរ') }}</span>
        <span class="chosen">{{ __('បានជ្រើសរើស') }}</span>
        <span class="male">{{ __('ប្រុសបានកក់') }}</span>
        <span class="female">{{ __('ស្រីបានកក់') }}</span>
    </div>
    <p id="pickHint">{!! __('អូសដើម្បីបង្វិល · រំកិល ឬច្បិចដើម្បីពង្រីក · ចុចលើ:nounដើម្បីជ្រើសរើស', ['noun' => '<span id="pickNoun">'.e(__('កៅអី')).'</span>']) !!}</p>
    <div class="cabin">
        <div id="seatmap" aria-label="{{ __('ផែនទីកៅអី') }}"></div>
    </div>
</section>

<div id="bar" hidden>
    <div class="trip-line"><b id="route"></b><span id="summary" aria-live="polite"></span></div>
    <div id="picked" aria-label="{{ __('កន្លែងដែលបានជ្រើសរើស') }}"></div>
    <div class="actions">
        <button id="clear" type="button" hidden>{{ __('សម្អាត') }}</button>
        <button id="next" type="button" class="primary"></button>
    </div>
</div>
<div id="peekBar" role="status">
    <span><b>{{ __('បន្ទប់ទឹក') }}</b> · {{ __('ទ្វាររអិល បង្គន់ ទឹកលាងដៃ និងកញ្ចក់') }}</span>
    <button id="leaveToilet" type="button" class="primary">{{ __('ត្រឡប់ទៅជ្រើសកន្លែង') }}</button>
</div>
</main>

<dialog id="checkout" aria-labelledby="checkoutTitle">
    <form method="post">
        @csrf
        <input type="hidden" name="day" value="{{ $day }}">
        <div id="fields"></div>
        <header class="trip-card">
            <small>{{ __('ការកក់របស់អ្នក') }}</small>
            <h2 id="tripRoute"></h2>
            <p id="tripWhen"></p>
            <div id="tripSeats" class="seat-tags"></div>
            <div class="sum"><span>{{ __('សរុប') }}</span><b id="tripTotal"></b></div>
            <code id="tripCode"></code>
        </header>
        <div class="form-body">
            <ol class="pay-steps" aria-hidden="true">
                <li @guest class="on" @else class="done" @endguest><i>1</i><span data-account-step>{{ auth()->user()?->name ?? __('គណនី') }}</span></li>
                <li><i>2</i>{{ __('អ្នកដំណើរ') }}</li>
                <li><i>3</i>{{ __('ការបង់ប្រាក់') }}</li>
            </ol>
            {{-- Guests sign in or register here, so the places they chose are kept. --}}
            <section data-part="account" @auth hidden @endauth>
                <h3>{{ __('ចូលគណនីដើម្បីកក់') }}</h3>
                <p class="account-lead">{{ __('សំបុត្ររបស់អ្នកនឹងត្រូវរក្សាទុកក្នុងគណនី ហើយព័ត៌មានរបស់អ្នកនឹងត្រូវបំពេញដោយស្វ័យប្រវត្តិ។') }}</p>
                <div class="account-tabs" role="tablist">
                    <button type="button" role="tab" aria-selected="true" data-tab="login">{{ __('ចូលគណនី') }}</button>
                    <button type="button" role="tab" aria-selected="false" data-tab="register">{{ __('បង្កើតគណនី') }}</button>
                </div>
                <div class="account-fields" data-form="login" data-action="{{ route('account.login.store') }}">
                    <label>{{ __('អ៊ីមែល') }}<input type="email" data-field="email" autocomplete="email"></label>
                    <label>{{ __('ពាក្យសម្ងាត់') }}<input type="password" data-field="password" autocomplete="current-password"></label>
                </div>
                <div class="account-fields" data-form="register" data-action="{{ route('account.register.store') }}" hidden>
                    <label>{{ __('ឈ្មោះពេញ') }}<input data-field="name" autocomplete="name" maxlength="100"></label>
                    <div class="pair">
                        <label>{{ __('អ៊ីមែល') }}<input type="email" data-field="email" autocomplete="email"></label>
                        <label>{{ __('លេខទូរស័ព្ទ') }}<input type="tel" data-field="phone" autocomplete="tel" placeholder="012 345 678"></label>
                    </div>
                    <div class="pair">
                        <label>{{ __('ពាក្យសម្ងាត់') }}<input type="password" data-field="password" autocomplete="new-password" minlength="8"></label>
                        <label>{{ __('បញ្ជាក់ពាក្យសម្ងាត់') }}<input type="password" data-field="password_confirmation" autocomplete="new-password" minlength="8"></label>
                    </div>
                </div>
                <p class="account-error" role="alert" hidden></p>
                <button type="button" class="primary" id="accountGo">{{ __('ចូលគណនី') }} →</button>
            </section>
            <section data-part="traveller" @guest hidden @endguest>
                <h3 id="checkoutTitle">{{ __('ព័ត៌មានអ្នកដំណើរ') }}</h3>
                <label>{{ __('ឈ្មោះអ្នកដំណើរ') }}<input name="passenger" required maxlength="100" autocomplete="name" placeholder="{{ __('ឈ្មោះពេញ') }}" value="{{ old('passenger') }}"></label>
                <fieldset class="gender">
                    <legend>{{ __('ភេទ') }} <small>{{ __('ជួយអ្នកដំណើរផ្សេងទៀតជ្រើសកន្លែងក្បែរគ្នា') }}</small></legend>
                    <label><input type="radio" name="gender" value="male" required @checked(old('gender') === 'male')><span><i class="male"></i>{{ __('ប្រុស') }}</span></label>
                    <label><input type="radio" name="gender" value="female" @checked(old('gender') === 'female')><span><i class="female"></i>{{ __('ស្រី') }}</span></label>
                </fieldset>
                <p id="neighbourNote" class="warning" role="status" hidden>
                    <span id="neighbourText"></span>
                    <button type="button" id="changeSeats" class="link">{{ __('ប្ដូរកន្លែង') }}</button>
                </p>
                <div class="pair">
                    <label>{{ __('លេខទូរស័ព្ទ') }}<input type="tel" name="phone" required pattern="\+?[0-9 ()\-]{8,20}" autocomplete="tel" placeholder="012 345 678" value="{{ old('phone') }}"></label>
                    <label>{{ __('អ៊ីមែល') }}<input type="email" name="email" required maxlength="254" autocomplete="email" placeholder="you@example.com" value="{{ old('email') }}"></label>
                </div>
                <button type="button" class="primary" id="toPayment">{{ __('បន្តទៅការបង់ប្រាក់') }} →</button>
            </section>
            <section data-part="payment" hidden>
                <h3>{{ __('ជ្រើសវិធីបង់ប្រាក់') }}</h3>
                <fieldset class="methods">
                    <legend class="sr-only">{{ __('វិធីបង់ប្រាក់') }}</legend>
                    @foreach(config('nhatrip.methods') as $methodKey)
                        @php($method = PaymentMethod::from($methodKey))
                        <label class="method">
                            <input type="radio" name="payment" value="{{ $method->value }}" required @checked((in_array(old('payment'),config('nhatrip.methods'),true) ? old('payment') : config('nhatrip.methods')[0]) === $method->value)>
                            <span>
                                <span class="logos">@foreach($method->logos() as $logo)<img src="/partners/{{ $logo }}" alt="" height="24">@endforeach</span>
                                <b>{{ $method->label() }}</b>
                                <small>{{ $method->hint() }}</small>
                            </span>
                        </label>
                    @endforeach
                </fieldset>

                <div class="pay-panel khqr" data-panel="qr">
                    <div class="khqr-card">
                        <header><img src="/partners/khqr.svg" alt="KHQR" height="22"></header>
                        <p class="merchant">{{ config('nhatrip.brand') }}</p>
                        <p class="amount"><b data-amount></b> <small data-dollars></small></p>
                        <div class="qr" aria-label="{{ __('កូដ QR សម្រាប់បង់ប្រាក់') }}" role="img"></div>
                        <p class="expires">{{ __('កូដផុតកំណត់ក្នុង') }} <b data-countdown>15:00</b></p>
                    </div>
                    <p class="pay-help" data-help="khqr">{{ __('បើកកម្មវិធីធនាគារណាមួយក្នុងកម្ពុជា ចុច «ស្កេន» ហើយស្កេនកូដនេះ។') }}</p>
                    <p class="pay-help" data-help="bank" hidden></p>
                </div>

                <div class="pay-panel" data-panel="card" hidden>
                    <div class="card-art" data-brand="">
                        <div class="card-face front">
                            <span class="chip"></span>
                            <span class="brand-logo"></span>
                            <b data-card-number>•••• •••• •••• ••••</b>
                            <span class="card-meta"><small>{{ __('ឈ្មោះលើកាត') }}</small><em data-card-name>{{ __('ឈ្មោះពេញ') }}</em></span>
                            <span class="card-meta right"><small>{{ __('ផុតកំណត់') }}</small><em data-card-expiry>MM/YY</em></span>
                        </div>
                        <div class="card-face back"><span class="strip"></span><span class="cvc"><em data-card-cvc>•••</em></span></div>
                    </div>
                    {{-- Card details stay in the browser: these inputs have no name, so they are never posted. --}}
                    <label>{{ __('លេខកាត') }}<input id="cardNumber" inputmode="numeric" autocomplete="cc-number" placeholder="4242 4242 4242 4242" maxlength="23"></label>
                    <div class="pair">
                        <label>{{ __('ផុតកំណត់') }}<input id="cardExpiry" inputmode="numeric" autocomplete="cc-exp" placeholder="MM/YY" maxlength="5"></label>
                        <label>CVC<input id="cardCvc" inputmode="numeric" autocomplete="cc-csc" placeholder="123" maxlength="4"></label>
                    </div>
                    <label>{{ __('ឈ្មោះលើកាត') }}<input id="cardName" autocomplete="cc-name" placeholder="SOK DARA"></label>
                    <p class="card-error" role="alert" hidden></p>
                    <p class="secure">🔒 {{ __('ព័ត៌មានកាតមិនត្រូវបានផ្ញើ ឬរក្សាទុកលើ NhaTrip ឡើយ') }}</p>
                </div>

                <div class="pay-panel" data-panel="cash" hidden>
                    <p class="note">{{ __('កន្លែងរបស់អ្នកត្រូវបានរក្សាទុក។ សូមបង់ប្រាក់នៅបញ្ជរស្ថានីយ យ៉ាងហោចណាស់ ៣០ នាទីមុនម៉ោងចេញ ពុំនោះទេកន្លែងអាចត្រូវលក់បន្ត។') }}</p>
                </div>

                <div class="coupon">
                    <label for="couponCode">{{ __('មានគូប៉ុងបញ្ចុះតម្លៃ?') }}</label>
                    <div class="coupon-row">
                        <input id="couponCode" autocomplete="off" maxlength="32" placeholder="NHA-XXXXXX">
                        <button type="button" id="applyCoupon">{{ __('ប្រើ') }}</button>
                    </div>
                    <input type="hidden" name="coupon" id="couponField">
                    <p class="coupon-result" role="status" hidden></p>
                </div>
                <dl class="pay-sum">
                    <dt>{{ __('តម្លៃសំបុត្រ') }}</dt><dd data-subtotal></dd>
                    <dt class="discount-line" hidden>{{ __('បញ្ចុះតម្លៃ') }} <span data-coupon-code></span></dt><dd class="discount-line" data-discount hidden></dd>
                    <dt class="grand">{{ __('ត្រូវបង់') }}</dt><dd class="grand" data-grand></dd>
                </dl>
                <p class="demo">{{ __('កំណែសាកល្បង · មិនមានការកាត់ប្រាក់ពិតទេ') }}</p>
                <button class="primary pay-button" id="payNow"><span data-pay-label></span></button>
                <button type="button" class="link back-link" id="backToTraveller">← {{ __('កែព័ត៌មានអ្នកដំណើរ') }}</button>
            </section>
            <p class="note">{{ __('មកដល់ស្ថានីយមុនម៉ោងចេញ ៣០ នាទី') }}</p>
        </div>
    </form>
</dialog>

@if($ticket = session('ticket'))
<dialog class="notice ticket" aria-labelledby="ticketTitle">
    <header>
        <span class="brand"><x-brand tone="dark" /></span>
        <b>{{ __('សំបុត្រអេឡិចត្រូនិច') }}</b>
        <em>{{ __('បានបញ្ជាក់') }}</em>
    </header>
    <div class="pass-route">
        <div><small>{{ __('ចេញ') }}</small><b>{{ $ticket['departs'] }}</b><span>{{ $ticket['from'] }}</span></div>
        <i aria-hidden="true"></i>
        <div><small>{{ __('មកដល់ប្រហែល') }}</small><b>{{ explode(' · ', $ticket['arrives'])[0] }}</b><span>{{ $ticket['to'] }}</span></div>
    </div>
    <h2 id="ticketTitle">{{ $ticket['from'] }} → {{ $ticket['to'] }}</h2>
    <dl>
        <dt>{{ __('ថ្ងៃចេញដំណើរ') }}</dt><dd>{{ \Carbon\CarbonImmutable::parse($ticket['day'])->format('d/m/Y') }} · {{ $ticket['departs'] }}</dd>
        <dt>{{ __('មកដល់ប្រហែល') }}</dt><dd>{{ $ticket['arrives'] }}</dd>
        <dt>{{ __('កន្លែងឡើង') }}</dt><dd>{{ $ticket['pickup'] }}</dd>
        <dt>{{ __('កន្លែងចុះ') }}</dt><dd>{{ $ticket['dropoff'] }}</dd>
        <dt>{{ __('រថយន្ត') }}</dt><dd>{{ $ticket['vehicle'] }} · {{ $ticket['code'] }}</dd>
        <dt>{{ __('អ្នកដំណើរ') }}</dt><dd>{{ $ticket['passenger'] }} · {{ $ticket['gender'] }} · {{ $ticket['phone'] }}</dd>
    </dl>
    <ul class="stubs">
        @foreach($ticket['rows'] as $row)
            <li>{{ __(':noun :seat បានកក់រួចរាល់', ['noun' => $ticket['seatNoun'], 'seat' => $row['label']]) }}<code>{{ $row['reference'] }}</code></li>
        @endforeach
    </ul>
    @if(($ticket['discount'] ?? 0) > 0)
        <p class="discount-note">{{ __('គូប៉ុង :code · បញ្ចុះ :amount ៛', ['code' => $ticket['coupon'], 'amount' => number_format($ticket['discount'])]) }}</p>
    @endif
    <p class="total">{{ __('សរុប') }} <b>{{ number_format(count($ticket['rows']) * $ticket['fare'] - ($ticket['discount'] ?? 0)) }} ៛</b> ·
        @if($ticket['paid'] ?? false)
            <span class="paid">{{ __('បានបង់តាម :method', ['method' => $ticket['payment']]) }}</span> <small>({{ __('សាកល្បង') }})</small>
        @else
            {{ __('បង់ពេលឡើងរថយន្ត') }}
        @endif
    </p>
    <button class="primary" type="button" onclick="print()">{{ __('បោះពុម្ពសំបុត្រ') }}</button>
</dialog>
@endif
@if($errors->any())
<dialog class="notice"><h2>{{ __('សូមពិនិត្យព័ត៌មានឡើងវិញ') }}</h2><p>{{ $errors->first() }}</p><a class="primary" href="/">{{ __('ចាប់ផ្ដើមឡើងវិញ') }}</a></dialog>
@endif
</body>
</html>
