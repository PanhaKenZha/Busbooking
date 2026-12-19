{{-- Khmer / English switch with flags. Picking a language reloads the same page in it. --}}
<nav {{ $attributes->merge(['class' => 'language']) }} aria-label="{{ __('ភាសា') }}">
    @foreach(config('nhatrip.languages') as $code => $language)
        <a href="{{ request()->fullUrlWithQuery(['lang' => $code]) }}" hreflang="{{ $code }}" lang="{{ $code }}" @if(app()->getLocale() === $code) aria-current="true" @endif>
            <img src="/flags/{{ $code }}.svg" alt="" width="22" height="15">
            <span>{{ $language }}</span>
        </a>
    @endforeach
</nav>
