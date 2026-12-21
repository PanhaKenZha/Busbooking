<x-site-layout :title="__('ដំណើររបស់ខ្ញុំ')">
    <header class="page-head">
        <div>
            <small>{{ __('គណនី') }} · {{ auth()->user()->name }}</small>
            <h1>{{ __('ដំណើររបស់ខ្ញុំ') }}</h1>
        </div>
        <a class="primary" href="{{ route('home') }}#results">{{ __('កក់ដំណើរថ្មី') }} →</a>
    </header>
    @foreach (['upcoming' => __('ដំណើរខាងមុខ'), 'past' => __('ដំណើរមុនៗ')] as $group => $heading)
        <section class="trip-group">
            <h2>{{ $heading }} <span>{{ ${$group}->count() }}</span></h2>
            @forelse (${$group} as $booking)
                <article class="my-trip {{ $booking['cancelled'] ? 'is-cancelled' : '' }}">
                    <div class="when">
                        <b>{{ \Carbon\CarbonImmutable::parse($booking['day'])->format('d') }}</b>
                        <span>{{ \Carbon\CarbonImmutable::parse($booking['day'])->translatedFormat('M Y') }}</span>
                        <small>{{ $booking['trip']?->time() }}</small>
                    </div>
                    <div class="what">
                        <h3>{{ $booking['route'] }}</h3>
                        <p>{{ $booking['trip']?->vehicle->label() }} · {{ $booking['trip']?->vehicle->seatNoun() }} {{ implode(', ', $booking['seats']) }}</p>
                        <code>{{ $booking['reference'] }}</code>
                    </div>
                    <div class="how">
                        <b>{{ number_format($booking['total']) }} ៛</b>
                        @if ($booking['cancelled'])
                            <span class="state cancelled">{{ __('បានលុបចោល') }}</span>
                        @elseif ($booking['paid'])
                            <span class="state paid">{{ __('បានបង់តាម :method', ['method' => $booking['payment']?->label()]) }}</span>
                        @else
                            <span class="state pending">{{ __('បង់ពេលឡើងរថយន្ត') }}</span>
                        @endif
                        @if ($booking['coupon'])<small>{{ __('គូប៉ុង') }} {{ $booking['coupon'] }}</small>@endif
                    </div>
                </article>
            @empty
                <p class="empty-note">{{ $group === 'upcoming' ? __('អ្នកមិនទាន់មានដំណើរខាងមុខទេ។') : __('មិនទាន់មានដំណើរមុនៗទេ។') }}</p>
            @endforelse
        </section>
    @endforeach
</x-site-layout>
