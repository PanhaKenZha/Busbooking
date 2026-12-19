@php($query = array_filter(['from' => $from, 'to' => $to, 'day' => $day, 'vehicle' => $filters['vehicle'] ?? null, 'period' => $filters['period'] ?? null, 'sort' => $filters['sort'] ?? null]))
<!doctype html>
<html lang="km">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>NhaTrip · កក់សំបុត្ររថយន្តក្រុង និងមីនីវ៉ាន់ទូទាំងកម្ពុជា</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Kantumruy+Pro:wght@400;500;600;700&display=swap">
<link rel="stylesheet" href="/booking.css">
<link rel="icon" type="image/svg+xml" href="/logo-mark.svg">
<link rel="stylesheet" href="/leaflet/leaflet.css">
<script src="/leaflet/leaflet.js" defer></script>
<script type="importmap">{"imports":{"three":"/three/three.module.min.js"}}</script>
<script type="module" src="/booking.js"></script>
<script type="module" src="/live-map.js"></script>
<script type="module" src="/tilt.js"></script>
</head>
<body data-step="0" data-vehicle="sleeper">
<canvas id="coach" aria-hidden="true"></canvas>
<button id="previewCabin" type="button">ទស្សនាខាងក្នុង · 3D</button>
<button id="centerView" type="button" hidden>ត្រឡប់ទៅកន្លែងដើម</button>
<nav id="demoRooms" hidden aria-label="មើលគំរូគ្រែគេង">
    <button data-room="single">គ្រែឯកត្តជន</button>
    <button data-room="double">គ្រែពីរនាក់</button>
    <button data-room="bus">ឡានក្រុង</button>
    <button data-room="van">មីនីវ៉ាន់</button>
    <a href="/?vehicle=sleeper#results">ជ្រើសជើងរថយន្ត</a>
</nav>
<div id="labels"></div>
<div id="seatTip" role="status" hidden></div>
<div id="walkStops"></div>
<div id="walkGuide" aria-live="polite">
    <span id="viewingBed"></span>
    <span class="at-bed">អូសឡើង ឬរំកិលកង់ម៉ៅស៍ ដើម្បីដើរតាមច្រក</span>
    <span class="in-aisle">រំកិលដើម្បីដើរ · ចុចលេខដើម្បីចូលមើល</span>
</div>

<header class="topbar">
    <a href="/" class="brand"><img class="mark" src="/logo-mark.svg" alt="" width="34" height="34"> NhaTrip</a>
    <nav class="links" aria-label="ម៉ឺនុយ">
        <a href="#results">ជើងរថយន្ត</a>
        <a href="#live">ផែនទីផ្ទាល់</a>
        <a href="#fleet">ប្រភេទរថយន្ត</a>
        <a href="#help">ជំនួយ</a>
    </nav>
    <ol class="steps" aria-label="ដំណាក់កាលកក់">
        <li><i>1</i><span>ជើងរថយន្ត</span></li>
        <li><i>2</i><span>ជ្រើសកន្លែង</span></li>
        <li><i>3</i><span>មើលកន្លែង</span></li>
        <li><i>4</i><span>ព័ត៌មាន</span></li>
    </ol>
    <button id="back" hidden>ត្រឡប់ក្រោយ</button>
</header>

<main>
<section id="departures">
    <nav class="models" aria-label="មើលរថយន្ត 3D">
        <button data-model="sleeper" aria-pressed="true">គ្រែគេង</button>
        <button data-model="bus" aria-pressed="false">ឡានក្រុង</button>
        <button data-model="van" aria-pressed="false">មីនីវ៉ាន់</button>
    </nav>
    <div class="hero">
        <small>NhaTrip · ធ្វើដំណើរទូទាំងកម្ពុជា និងទៅប្រទេសជិតខាង</small>
        <h1>កក់សំបុត្ររថយន្ត<br>ទៅគ្រប់ទិសទី</h1>
        <p class="facts">
            <span><b>{{ $network['cities'] }}</b> ទីក្រុង</span>
            <span><b>{{ $network['routes'] }}</b> ខ្សែផ្លូវ</span>
            <span><b>{{ $network['departures'] }}</b> ជើងរៀងរាល់ថ្ងៃ</span>
        </p>
        <form class="search" action="/#results">
            <label>ចេញពី
                <select name="from">
                    @foreach($cities as $city => [$english])
                        <option value="{{ $city }}" @selected($from === $city)>{{ $city }} · {{ $english }}</option>
                    @endforeach
                </select>
            </label>
            <button type="button" id="swap" aria-label="ប្ដូរទិសដៅ" title="ប្ដូរទិសដៅ">⇄</button>
            <label>ទៅកាន់
                <select name="to">
                    <option value="">គ្រប់ទិសដៅ</option>
                    @foreach($cities as $city => [$english])
                        <option value="{{ $city }}" @selected($to === $city)>{{ $city }} · {{ $english }}</option>
                    @endforeach
                </select>
            </label>
            <label>ថ្ងៃចេញដំណើរ
                <input type="date" required name="day" min="{{ today()->toDateString() }}" value="{{ $day }}">
            </label>
            <button class="primary">ស្វែងរក</button>
        </form>
        <nav class="popular" aria-label="ខ្សែផ្លូវពេញនិយម">
            <span>ពេញនិយម៖</span>
            @foreach($popular as [$origin, $destination])
                <a href="/?{{ Arr::query(['from' => $origin, 'to' => $destination, 'day' => $day]) }}#results" @if($origin === $from && $destination === $to) aria-current="true" @endif>{{ $origin }} → {{ $destination }}</a>
            @endforeach
        </nav>
    </div>

    <div class="results" id="results">
        <div class="heading">
            <div>
                <h2>{{ $from }} <span>→</span> {{ $to ?? 'គ្រប់ទិសដៅ' }}</h2>
                <p>
                    {{ \Carbon\CarbonImmutable::parse($day)->translatedFormat('l') }} {{ \Carbon\CarbonImmutable::parse($day)->format('d/m/Y') }}
                    · <b>{{ $stats['departures'] }}</b> ជើង
                    · រថយន្ត <b>{{ $stats['departures'] }}</b> គ្រឿង ({{ $stats['vehicles'] }} ប្រភេទ)
                    · ទំនេរ <b>{{ $stats['free'] }}</b>/{{ $stats['seats'] }} កន្លែង
                </p>
            </div>
            <form class="sort" action="/#results">
                @foreach(array_diff_key($query, ['sort' => 1]) as $name => $value)
                    <input type="hidden" name="{{ $name }}" value="{{ $value }}">
                @endforeach
                <label>តម្រៀបតាម
                    <select name="sort" id="sort">
                        @foreach(['time' => 'ម៉ោងចេញ', 'price' => 'តម្លៃថោកបំផុត', 'duration' => 'រយៈពេលខ្លីបំផុត'] as $value => $label)
                            <option value="{{ $value }}" @selected(($filters['sort'] ?? 'time') === $value)>{{ $label }}</option>
                        @endforeach
                    </select>
                </label>
                <noscript><button>តម្រៀប</button></noscript>
            </form>
        </div>

        <nav class="dates" aria-label="ជ្រើសរើសថ្ងៃ">
            @foreach($dates as $date)
                <a href="/?{{ Arr::query([...$query, 'day' => $date['date']]) }}#results" @if($date['date'] === $day) aria-current="date" @endif>
                    <span>{{ $date['weekday'] }}</span>
                    <b>{{ $date['label'] }}</b>
                    <em>{{ $date['cheapest'] ? 'ពី '.number_format($date['cheapest']).' ៛' : 'អស់ជើង' }}</em>
                </a>
            @endforeach
        </nav>

        <div class="toolbar">
            <nav class="chips" aria-label="ប្រភេទរថយន្ត">
                <a href="/?{{ Arr::query(array_diff_key($query, ['vehicle' => 1])) }}#results" @if(empty($filters['vehicle'])) aria-current="true" @endif>ទាំងអស់ <span>{{ $vehicleCounts->sum() }}</span></a>
                @foreach(\App\VehicleType::cases() as $type)
                    <a href="/?{{ Arr::query([...$query, 'vehicle' => $type->value]) }}#results" @if(($filters['vehicle'] ?? null) === $type->value) aria-current="true" @endif>
                        {{ $type->label() }} <span>{{ $vehicleCounts->get($type->value, 0) }}</span>
                    </a>
                @endforeach
            </nav>
            <nav class="chips" aria-label="ម៉ោងចេញដំណើរ">
                @foreach(\App\Models\Trip::PERIODS as $key => [$label, $hour])
                    @php($active = ($filters['period'] ?? null) === $key)
                    <a href="/?{{ Arr::query($active ? array_diff_key($query, ['period' => 1]) : [...$query, 'period' => $key]) }}#results" @if($active) aria-current="true" @endif>
                        {{ $label }} <span>{{ $periodCounts->get($key, 0) }}</span>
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
            <article class="ride" data-vehicle="{{ $trip->vehicle->value }}">
                <figure class="ride-art" aria-hidden="true"><img src="/assets/nhatrip/fleet-{{ $trip->vehicle->value }}.webp" alt="" width="520" loading="lazy"></figure>
                <div class="when">
                    <div class="times">
                        <b>{{ $trip->time() }}</b>
                        <span class="leg">{{ $trip->durationLabel() }}</span>
                        <b>{{ $arrival->format('H:i') }}@if($days = $trip->daysLaterOn($day))<sup>+{{ $days }}</sup>@endif</b>
                    </div>
                    <div class="stops">
                        <span><i class="dot"></i>{{ $trip->origin }} · {{ $trip->pickup }}</span>
                        <span><i class="dot end"></i>{{ $trip->destination }} · {{ $trip->dropoff }}</span>
                    </div>
                </div>
                <div class="what">
                    <span class="kind">{{ $trip->vehicle->label() }}</span>
                    <ul class="perks">
                        @foreach($trip->vehicle->amenities() as $amenity)
                            <li>{{ $amenity }}</li>
                        @endforeach
                    </ul>
                    <code>{{ $trip->code }}</code>
                </div>
                <div class="seats @if($left <= 5) few @endif">
                    <span>នៅសល់ <b>{{ $left }}</b>/{{ $capacity }} {{ $trip->vehicle->seatNoun() }}</span>
                    <i class="bar" style="--fill: {{ round($left / $capacity * 100) }}%"></i>
                </div>
                <div class="price">
                    <strong>{{ number_format($trip->fare) }} ៛</strong>
                    <span>≈ ${{ $trip->dollars() }} / នាក់</span>
                    <button class="trip primary"
                        data-code="{{ $trip->code }}"
                        data-fare="{{ $trip->fare }}"
                        data-vehicle="{{ $trip->vehicle->value }}"
                        data-vehicle-label="{{ $trip->vehicle->label() }}"
                        data-capacity="{{ $capacity }}"
                        data-reserved="{{ $taken->toJson() }}"
                        data-route="{{ $trip->origin }} → {{ $trip->destination }}"
                        data-when="{{ $trip->time() }} · {{ \Carbon\CarbonImmutable::parse($day)->format('d/m/Y') }}"
                        @disabled($left <= 0)>{{ $left > 0 ? 'ជ្រើសរើស'.$trip->vehicle->seatNoun() : 'អស់កន្លែងហើយ' }}</button>
                </div>
            </article>
        @empty
            <div class="empty">
                <h3>មិនមានជើងរថយន្តសម្រាប់ការស្វែងរកនេះទេ</h3>
                <p>សូមសាកល្បងថ្ងៃផ្សេង ប្រភេទរថយន្តផ្សេង ឬខ្សែផ្លូវពេញនិយមខាងលើ។</p>
                <a class="primary" href="/?{{ Arr::query(['from' => $from, 'to' => $to, 'day' => $day]) }}#results">សម្អាតតម្រង</a>
            </div>
        @endforelse
        </div>

        <section id="live" class="live" data-from="{{ $from }}" data-to="{{ $to }}">
            <div class="heading">
                <div>
                    <h2>រថយន្តកំពុងធ្វើដំណើរ <em class="on-air">ផ្ទាល់</em></h2>
                    <p>ទីតាំងប៉ាន់ស្មានតាមម៉ោងចេញ និងរយៈពេលធ្វើដំណើរ · ធ្វើបច្ចុប្បន្នភាពរៀងរាល់នាទី <span id="liveUpdated"></span></p>
                </div>
            </div>
            <div class="live-body">
                <div id="liveMap" class="live-map" role="region" aria-label="ផែនទីរថយន្តកំពុងធ្វើដំណើរ" tabindex="0"></div>
                <ol id="liveList" class="live-list" aria-live="polite"></ol>
            </div>
        </section>

        <section id="fleet" class="fleet">
            <h2>ប្រភេទរថយន្តរបស់យើង</h2>
            <div>
                @foreach(\App\VehicleType::cases() as $type)
                    <article>
                        <img class="fleet-art" src="/assets/nhatrip/fleet-{{ $type->value }}.webp" alt="" width="520" loading="lazy">
                        <h3>{{ $type->label() }}</h3>
                        <p><b>{{ $type->capacity() }}</b> {{ $type->seatNoun() }}</p>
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
            <div>
                <a href="/" class="brand"><img class="mark" src="/logo-mark.svg" alt="" width="34" height="34"> NhaTrip</a>
                <p>សំបុត្រត្រូវបានបញ្ជាក់ភ្លាមៗ។ បង់ប្រាក់នៅពេលឡើងរថយន្ត។ សូមមកដល់ស្ថានីយមុនម៉ោងចេញ ៣០ នាទី ហើយបង្ហាញលេខកូដកក់។</p>
            </div>
            <div>
                <h3>ខ្សែផ្លូវពេញនិយម</h3>
                @foreach($popular as [$origin, $destination])
                    <a href="/?{{ Arr::query(['from' => $origin, 'to' => $destination]) }}#results">{{ $origin }} → {{ $destination }}</a>
                @endforeach
            </div>
        </footer>
    </div>
</section>

<section id="map" hidden>
    <div class="legend">
        <span class="free">ទំនេរ</span>
        <span class="chosen">បានជ្រើសរើស</span>
        <span class="male">ប្រុសបានកក់</span>
        <span class="female">ស្រីបានកក់</span>
    </div>
    <p id="pickHint">អូសដើម្បីបង្វិល · រំកិល ឬច្បិចដើម្បីពង្រីក · ចុចលើ<span id="pickNoun">កៅអី</span>ដើម្បីជ្រើសរើស</p>
    <div class="cabin">
        <div id="seatmap" aria-label="ផែនទីកៅអី"></div>
    </div>
</section>

<div id="bar" hidden>
    <div class="trip-line"><b id="route"></b><span id="summary" aria-live="polite"></span></div>
    <div id="picked" aria-label="កន្លែងដែលបានជ្រើសរើស"></div>
    <div class="actions">
        <button id="clear" type="button" hidden>សម្អាត</button>
        <button id="next" type="button" class="primary"></button>
    </div>
</div>
<div id="peekBar" role="status">
    <span><b>បន្ទប់ទឹក</b> · ទ្វាររអិល បង្គន់ ទឹកលាងដៃ និងកញ្ចក់</span>
    <button id="leaveToilet" type="button" class="primary">ត្រឡប់ទៅជ្រើសកន្លែង</button>
</div>
</main>

<dialog id="checkout" aria-labelledby="checkoutTitle">
    <form method="post">
        @csrf
        <input type="hidden" name="day" value="{{ $day }}">
        <div id="fields"></div>
        <header class="trip-card">
            <small>ការកក់របស់អ្នក</small>
            <h2 id="tripRoute"></h2>
            <p id="tripWhen"></p>
            <div id="tripSeats" class="seat-tags"></div>
            <div class="sum"><span>សរុប · បង់ពេលឡើងរថយន្ត</span><b id="tripTotal"></b></div>
            <code id="tripCode"></code>
        </header>
        <div class="form-body">
            <h3 id="checkoutTitle">ព័ត៌មានអ្នកដំណើរ</h3>
            <label>ឈ្មោះអ្នកដំណើរ<input name="passenger" required maxlength="100" autocomplete="name" placeholder="ឈ្មោះពេញ" value="{{ old('passenger') }}"></label>
            <fieldset class="gender">
                <legend>ភេទ <small>ជួយអ្នកដំណើរផ្សេងទៀតជ្រើសកន្លែងក្បែរគ្នា</small></legend>
                <label><input type="radio" name="gender" value="male" required @checked(old('gender') === 'male')><span><i class="male"></i>ប្រុស</span></label>
                <label><input type="radio" name="gender" value="female" @checked(old('gender') === 'female')><span><i class="female"></i>ស្រី</span></label>
            </fieldset>
            <p id="neighbourNote" class="warning" role="status" hidden>
                <span id="neighbourText"></span>
                <button type="button" id="changeSeats" class="link">ប្ដូរកន្លែង</button>
            </p>
            <div class="pair">
                <label>លេខទូរស័ព្ទ<input type="tel" name="phone" required pattern="\+?[0-9 ()\-]{8,20}" autocomplete="tel" placeholder="012 345 678" value="{{ old('phone') }}"></label>
                <label>អ៊ីមែល<input type="email" name="email" required maxlength="254" autocomplete="email" placeholder="you@example.com" value="{{ old('email') }}"></label>
            </div>
            <p class="note">បង់ប្រាក់នៅពេលឡើងរថយន្ត · មកដល់មុនម៉ោងចេញ ៣០ នាទី</p>
            <button class="primary">បញ្ជាក់ការកក់</button>
        </div>
    </form>
</dialog>

@if($ticket = session('ticket'))
<dialog class="notice ticket" aria-labelledby="ticketTitle">
    <header>
        <span class="brand"><img class="mark" src="/logo-mark.svg" alt="" width="34" height="34"> NhaTrip</span>
        <b>សំបុត្រអេឡិចត្រូនិច</b>
        <em>បានបញ្ជាក់</em>
    </header>
    <div class="pass-route">
        <div><small>ចេញ</small><b>{{ $ticket['departs'] }}</b><span>{{ $ticket['from'] }}</span></div>
        <i aria-hidden="true"></i>
        <div><small>មកដល់ប្រហែល</small><b>{{ explode(' · ', $ticket['arrives'])[0] }}</b><span>{{ $ticket['to'] }}</span></div>
    </div>
    <h2 id="ticketTitle">{{ $ticket['from'] }} → {{ $ticket['to'] }}</h2>
    <dl>
        <dt>ថ្ងៃចេញដំណើរ</dt><dd>{{ \Carbon\CarbonImmutable::parse($ticket['day'])->format('d/m/Y') }} · {{ $ticket['departs'] }}</dd>
        <dt>មកដល់ប្រហែល</dt><dd>{{ $ticket['arrives'] }}</dd>
        <dt>កន្លែងឡើង</dt><dd>{{ $ticket['pickup'] }}</dd>
        <dt>កន្លែងចុះ</dt><dd>{{ $ticket['dropoff'] }}</dd>
        <dt>រថយន្ត</dt><dd>{{ $ticket['vehicle'] }} · {{ $ticket['code'] }}</dd>
        <dt>អ្នកដំណើរ</dt><dd>{{ $ticket['passenger'] }} · {{ $ticket['gender'] }} · {{ $ticket['phone'] }}</dd>
    </dl>
    <ul class="stubs">
        @foreach($ticket['rows'] as $row)
            <li>{{ $ticket['seatNoun'] }} {{ $row['label'] }} បានកក់រួចរាល់<code>{{ $row['reference'] }}</code></li>
        @endforeach
    </ul>
    <p class="total">សរុប <b>{{ number_format(count($ticket['rows']) * $ticket['fare']) }} ៛</b> · បង់ពេលឡើងរថយន្ត</p>
    <button class="primary" type="button" onclick="print()">បោះពុម្ពសំបុត្រ</button>
</dialog>
@endif
@if($errors->any())
<dialog class="notice"><h2>សូមពិនិត្យព័ត៌មានឡើងវិញ</h2><p>{{ $errors->first() }}</p><a class="primary" href="/">ចាប់ផ្ដើមឡើងវិញ</a></dialog>
@endif
</body>
</html>
