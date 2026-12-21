@use('App\PaymentMethod')
@use('App\Place')
@use('Illuminate\Support\Carbon')
@php($labels = ['total'=>__('សំបុត្រទាំងអស់'),'pending'=>__('រង់ចាំទូទាត់'),'paid'=>__('បានបង់ប្រាក់'),'cancelled'=>__('បានលុបចោល')])
@php($week = collect($insights['week']))
@php($peak = max(1, $week->max('tickets')))
@php($filtered = filled($filters['q'] ?? null) || filled($filters['day'] ?? null))
<x-admin-layout>
    <script type="importmap">{"imports":{"three":"/three/three.module.min.js"}}</script>
    <script type="module" src="{{ asset('panel-coach.js') }}"></script>
    <section class="fleet-banner">
        <div class="fleet-copy">
            <small>{{ config('nhatrip.brand') }} · {{ now()->format('d / m / Y') }}</small>
            <h1>{{ __('សួស្តី :name', ['name' => auth()->user()->name]) }}</h1>
            <p>{{ __('ទិដ្ឋភាពទូទៅនៃការកក់ ការទូទាត់ និងជើងរថយន្តដែលនឹងចេញដំណើរ។') }}</p>
            <dl class="hero-figures">
                <div><dt>{{ __('ចំណូលថ្ងៃនេះ') }}</dt><dd>{{ number_format($insights['takings']) }} ៛</dd></div>
                <div><dt>{{ __('សំបុត្រថ្មីថ្ងៃនេះ') }}</dt><dd>{{ number_format($week->last()['tickets']) }}</dd></div>
                <div><dt>{{ __('ជើងចេញបន្ទាប់') }}</dt><dd>{{ count($insights['departures']) }}</dd></div>
            </dl>
            <div class="shortcuts">
                <a href="{{ route('panel.routes') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>{{ __('ជើងរថយន្តថ្មី') }}</a>
                <a href="{{ route('panel.coupons') }}">{{ __('គូប៉ុងបញ្ចុះតម្លៃ') }}</a>
                <a href="{{ route('panel.payments') }}">{{ __('ការទូទាត់') }}</a>
            </div>
        </div>
        <div class="fleet-model">
            <img src="{{ asset('assets/nhatrip/fleet-sleeper.webp') }}" alt="">
            <canvas id="panelCoach" data-brand="{{ config('nhatrip.brand') }}" tabindex="0" aria-label="{{ __('រថយន្ត 3D · អូស ឬប្រើគ្រាប់ចុចព្រួញដើម្បីបង្វិល') }}"></canvas>
            <small>{{ __('អូសដើម្បីបង្វិល · 3D') }}</small>
        </div>
    </section>

    <section class="stats kpis" aria-label="{{ __('ស្ថានភាពសំបុត្រ') }}">
        @foreach ($labels as $key => $title)
            @php($share = $counts->total ? round($counts->$key / $counts->total * 100) : 0)
            <a class="kpi {{ $key }}" href="{{ route('admin.tickets', array_filter(array_merge($filters,['status'=>$key==='total'?null:$key]),fn ($value)=>$value!==null)) }}" @if (($filters['status'] ?? 'total') === $key) aria-current="page" @endif>
                <span class="kpi-top">
                    <span class="stat-symbol" aria-hidden="true">
                        <svg viewBox="0 0 24 24"><path d="{{ match($key) {
                            'total'=>'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14',
                            'paid'=>'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M8 12l3 3 5-6',
                            'pending'=>'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M12 6v6l4 2',
                            'cancelled'=>'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M9 9l6 6m0-6-6 6',
                        } }}"/></svg>
                    </span>
                    {{ $title }}
                </span>
                <strong>{{ number_format($counts->$key) }}</strong>
                @if ($key === 'total')
                    <small>{{ __(':count កក់ក្នុង 7 ថ្ងៃចុងក្រោយ', ['count' => number_format($week->sum('tickets'))]) }}</small>
                @else
                    <span class="meter" aria-hidden="true"><i style="width:{{ $share }}%"></i></span>
                    <small>{{ __(':share% នៃសំបុត្រទាំងអស់', ['share' => $share]) }}</small>
                @endif
            </a>
        @endforeach
    </section>

    <section class="insights">
        <article class="card chart-card">
            <div class="card-head">
                <div><b>{{ __('ការកក់ 7 ថ្ងៃចុងក្រោយ') }}</b><small>{{ __('ចំនួនសំបុត្រតាមថ្ងៃដែលបានកក់') }}</small></div>
                <p class="figure">{{ number_format($week->sum('tickets')) }}<small>{{ __('សំបុត្រ') }}</small></p>
            </div>
            <ol class="bars">
                @foreach ($week as $point)
                    @php($label = $loop->last ? __('ថ្ងៃនេះ') : $point['day']->format('d/m'))
                    <li @class(['today' => $loop->last, 'peak' => $point['tickets'] === $peak && $peak > 0]) style="--h:{{ round($point['tickets'] / $peak * 100) }}%">
                        <span class="bar" tabindex="0" aria-label="{{ $label }} · {{ $point['tickets'] === 1 ? __('1 សំបុត្រ') : __(':count សំបុត្រ', ['count' => $point['tickets']]) }}">
                            <em>{{ $point['tickets'] }}</em>
                        </span>
                        <small>{{ $label }}</small>
                    </li>
                @endforeach
            </ol>
        </article>
        <article class="card departures">
            <div class="card-head">
                <div><b>{{ __('ជើងចេញដំណើរបន្ទាប់') }}</b><small>{{ __('ជើងដែលមានអ្នកដំណើរកក់រួច') }}</small></div>
                <a href="{{ route('panel.routes') }}">{{ __('ទាំងអស់') }}</a>
            </div>
            @forelse ($insights['departures'] as ['trip' => $trip, 'day' => $day, 'booked' => $booked])
                @php($date = Carbon::parse($day))
                <div class="departure">
                    <time datetime="{{ $day }}T{{ $trip->time() }}"><b>{{ $trip->time() }}</b><small>{{ $date->isToday() ? __('ថ្ងៃនេះ') : ($date->isTomorrow() ? __('ស្អែក') : $date->format('d/m')) }}</small></time>
                    <div>
                        <b>{{ Place::route($trip->origin, $trip->destination) }}</b>
                        <span class="meter" aria-hidden="true"><i style="width:{{ min(100, round($booked / $trip->vehicle->capacity() * 100)) }}%"></i></span>
                    </div>
                    <span class="seats"><b>{{ $booked }}</b>/{{ $trip->vehicle->capacity() }}</span>
                </div>
            @empty
                <p class="empty-note">{{ __('មិនទាន់មានការកក់សម្រាប់ជើងខាងមុខទេ។') }}</p>
            @endforelse
        </article>
    </section>

    <section class="card list board">
        <div class="board-head">
            <div>
                <b>{{ $labels[$filters['status'] ?? 'total'] }}</b>
                <small>{{ $tickets->total() === 1 ? __('1 លទ្ធផល') : __(':count លទ្ធផល', ['count' => number_format($tickets->total())]) }}@if ($filtered) · {{ __('បានត្រង') }}@endif</small>
            </div>
            <form class="toolbar" action="{{ route('admin.tickets') }}">
                <label class="search">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.3-4.3 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg>
                    <input type="search" name="q" value="{{ $filters['q'] ?? '' }}" aria-label="{{ __('ស្វែងរក') }}" placeholder="{{ __('លេខសំបុត្រ ឈ្មោះ ទូរស័ព្ទ អ៊ីមែល ឬលេខជើង') }}">
                </label>
                <input type="date" name="day" value="{{ $filters['day'] ?? '' }}" aria-label="{{ __('ថ្ងៃចេញដំណើរ') }}" title="{{ __('ថ្ងៃចេញដំណើរ') }}">
                <input type="hidden" name="status" value="{{ $filters['status'] ?? '' }}">
                <button>{{ __('ស្វែងរក') }}</button>
                @if ($filtered || isset($filters['status']))<a class="clear" href="{{ route('admin.tickets') }}">{{ __('សម្អាត') }}</a>@endif
            </form>
        </div>
        <div class="row headings"><span>{{ __('អ្នកដំណើរ') }}</span><span>{{ __('ផ្លូវ') }}</span><span>{{ __('ចេញដំណើរ') }}</span><span>{{ __('កន្លែង') }}</span><span>{{ __('តម្លៃ') }}</span><span>{{ __('ស្ថានភាព') }}</span><span></span></div>
        @forelse ($tickets as $ticket)
            @php($trip = $trips->get($ticket->service))
            @php($seat = $trip?->vehicle->seatLabel((int) $ticket->seat) ?? $ticket->seat)
            @php($status = $ticket->cancelled_at ? 'cancelled' : ($ticket->paid_at ? 'paid' : 'pending'))
            @php($editable = !$ticket->cancelled_at && $trip && !$trip->hasDepartedOn($ticket->day))
            @php($payment = PaymentMethod::tryFrom($ticket->payment ?? ''))
            @php($journey = $trip ? Place::name($trip->origin).' → '.Place::name($trip->destination) : '—')
            @php($price = ($ticket->fare ?? $trip?->fare ?? 0) - ($ticket->discount ?? 0))
            @php($initial = mb_strtoupper(mb_substr(trim($ticket->passenger), 0, 1)))
            <article class="row">
                <div class="who">
                    <span class="avatar {{ $ticket->gender }}" aria-hidden="true">{{ $initial }}</span>
                    <span><b>{{ $ticket->passenger }}</b><small>{{ $ticket->phone }}</small></span>
                </div>
                <div class="trip-route">
                    @if ($trip)<b>{{ Place::name($trip->origin) }} <i aria-hidden="true">→</i> {{ Place::name($trip->destination) }}</b>@else<b>—</b>@endif
                    <small>{{ $ticket->service }}</small>
                </div>
                <div><b>{{ Carbon::parse($ticket->day)->format('d/m/Y') }}</b><small>{{ $trip?->time() }}</small></div>
                <div><span class="seat-chip">{{ $trip?->vehicle->seatNoun() }} <b>{{ $seat }}</b></span></div>
                <div class="amount"><b>{{ number_format($price) }} ៛</b><small>{{ $payment?->label() ?? '—' }}</small></div>
                <div><span class="badge {{ $status }}">{{ $labels[$status] }}</span></div>
                <button class="open" onclick="document.getElementById('ticket-{{ $ticket->id }}').showModal()">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/></svg>{{ __('មើល') }}
                </button>
            </article>
            <dialog id="ticket-{{ $ticket->id }}" class="ticket-dialog">
                <div class="ticket-top">
                    <form method="dialog" class="close"><button aria-label="{{ __('បិទ') }}">×</button></form>
                    <small>{{ config('nhatrip.brand') }} · {{ $ticket->service }}</small>
                    <h2>{{ $journey }}</h2>
                    <span class="badge {{ $status }}">{{ $labels[$status] }}</span>
                </div>
                <dl class="ticket-facts">
                    <div><dt>{{ __('ថ្ងៃចេញដំណើរ') }}</dt><dd>{{ Carbon::parse($ticket->day)->format('d/m/Y') }}</dd></div>
                    <div><dt>{{ __('ម៉ោង') }}</dt><dd>{{ $trip?->time() ?? '—' }}</dd></div>
                    <div><dt>{{ $trip?->vehicle->seatNoun() ?? __('កន្លែង') }}</dt><dd>{{ $seat }}</dd></div>
                    <div><dt>{{ $ticket->fare === null ? __('តម្លៃបច្ចុប្បន្ន') : __('តម្លៃសំបុត្រ') }}</dt><dd>{{ number_format($price) }} ៛</dd></div>
                </dl>
                @if ($trip)
                    <ol class="ticket-stops">
                        <li><b>{{ __('ឡើងនៅ :place', ['place' => Place::terminal($trip->origin)]) }}</b><small>{{ $trip->vehicle->label() }} · {{ $trip->time() }}</small></li>
                        <li><b>{{ __('ចុះនៅ :place', ['place' => Place::terminal($trip->destination)]) }}</b><small>{{ $trip->arrivalOn($ticket->day)->format('d/m/Y H:i') }}</small></li>
                    </ol>
                @endif
                <div class="ticket-person">
                    <span class="avatar {{ $ticket->gender }}" aria-hidden="true">{{ $initial }}</span>
                    <p><b>{{ $ticket->passenger }}</b><small>{{ $ticket->phone }} · {{ $ticket->email }}</small></p>
                </div>
                <code>{{ $ticket->reference }}</code>
                <p class="ticket-pay">{{ $payment?->label() }} @if ($payment?->paysNow()) ({{ __('សាកល្បង') }}) @endif
                    @if ($ticket->coupon)<span class="coupon-chip">{{ $ticket->coupon }}</span> {{ __('បញ្ចុះ :amount ៛', ['amount' => number_format($ticket->discount)]) }}@endif
                    @if ($ticket->paid_at)<small>{{ __('បានបង់ :time', ['time' => $ticket->paid_at]) }}</small>@endif
                    @if ($ticket->cancelled_at)<small>{{ __('បានលុបចោលនៅ :time', ['time' => $ticket->cancelled_at]) }}</small>@endif
                </p>
                <button class="print" onclick="window.print()">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9V3h12v6 M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2 M6 14h12v7H6z"/></svg>{{ __('បោះពុម្ពសំបុត្រ') }}
                </button>
                @if ($status === 'pending' && $payment === PaymentMethod::Cash)
                    <details>
                        <summary>{{ __('ទទួលសាច់ប្រាក់') }}</summary>
                        <form method="post" action="{{ route('admin.tickets.update', $ticket->reference) }}">
                            @csrf @method('PATCH')
                            <label><input type="checkbox" name="confirm" value="1" required> {{ __('បានទទួលសាច់ប្រាក់រួចហើយ') }}</label>
                            <button name="action" value="collect">{{ __('បញ្ជាក់ការទូទាត់') }}</button>
                        </form>
                    </details>
                @endif
                @if ($editable)
                    <details>
                        <summary>{{ __('កែប្រែព័ត៌មានអ្នកដំណើរ') }}</summary>
                        <form method="post" action="{{ route('admin.tickets.update', $ticket->reference) }}">
                            @csrf @method('PATCH')
                            <label>{{ __('ឈ្មោះ') }}<input name="passenger" required maxlength="100" value="{{ $ticket->passenger }}"></label>
                            <label>{{ __('ទូរស័ព្ទ') }}<input type="tel" name="phone" required value="{{ $ticket->phone }}"></label>
                            <label>{{ __('អ៊ីមែល') }}<input name="email" type="email" required value="{{ $ticket->email }}"></label>
                            <button name="action" value="edit">{{ __('រក្សាទុក') }}</button>
                        </form>
                    </details>
                    <details>
                        <summary class="cancelled">{{ __('លុបចោលសំបុត្រ') }}</summary>
                        <form method="post" action="{{ route('admin.tickets.update', $ticket->reference) }}">
                            @csrf @method('PATCH')
                            <p>{{ __('កន្លែង :seat នឹងអាចកក់វិញបាន។ ប្រព័ន្ធមិនសងប្រាក់ដោយស្វ័យប្រវត្តិទេ។', ['seat' => $seat]) }}</p>
                            <label><input type="checkbox" name="confirm" value="1" required> {{ __('ខ្ញុំបញ្ជាក់ការលុបចោល') }}</label>
                            <button class="danger" name="action" value="cancel">{{ __('លុបចោលសំបុត្រ') }}</button>
                        </form>
                    </details>
                @endif
            </dialog>
        @empty
            <div class="empty-state">
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14"/></svg>
                <b>{{ __('រកមិនឃើញសំបុត្រ') }}</b>
                <small>{{ __('សាកល្បងពាក្យស្វែងរកផ្សេង ឬសម្អាតតម្រង។') }}</small>
            </div>
        @endforelse
        @if ($tickets->hasPages())
            <footer class="pager">
                @if ($tickets->previousPageUrl())<a href="{{ $tickets->previousPageUrl() }}" rel="prev">{{ __('‹ ទំព័រមុន') }}</a>@endif
                <span>{{ $tickets->currentPage() }} / {{ $tickets->lastPage() }}</span>
                @if ($tickets->nextPageUrl())<a href="{{ $tickets->nextPageUrl() }}" rel="next">{{ __('ទំព័របន្ទាប់ ›') }}</a>@endif
            </footer>
        @endif
    </section>
</x-admin-layout>
