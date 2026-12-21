@php($section=$isCountry?'countries':'locations')
@php($label=$isCountry?__('ប្រទេស'):__('ទីតាំង'))
<x-admin-layout>
    <x-panel-head eyebrow="{{ __('បណ្ដាញ') }} · {{ $label }}" :title="$isCountry?__('ប្រទេស'):__('ទីតាំង និងស្ថានីយ')" :count="$records->count()"
        :lead="$isCountry ? __('ប្រទេសដែលរថយន្តធ្វើដំណើរទៅដល់។') : __('ទីក្រុង ស្ថានីយ និងទីតាំងលើផែនទីសម្រាប់ឡើង និងចុះរថយន្ត។')"
        :icon="$isCountry ? 'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0 M2 12h20 M12 2q-9 10 0 20 9-10 0-20' : 'M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0'">
        @if ($editing)<a class="btn ghost" href="{{ route('panel.'.$section) }}">+ {{ $isCountry ? __('បន្ថែមប្រទេសថ្មី') : __('បន្ថែមទីតាំងថ្មី') }}</a>@endif
    </x-panel-head>
    <div class="workspace">
        <form class="card editor" method="post" action="{{ route($isCountry?'panel.country.save':'panel.location.save',$editing?->id) }}">
            @csrf
            <h2>
                <span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="{{ $editing ? 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' : 'M12 5v14M5 12h14' }}"/></svg></span>
                <span>{{ $isCountry ? ($editing ? __('កែប្រែប្រទេស') : __('បន្ថែមប្រទេស')) : ($editing ? __('កែប្រែទីតាំង') : __('បន្ថែមទីតាំង')) }}@if ($editing)<small>{{ $editing->english }}</small>@endif</span>
            </h2>
            @unless ($isCountry)
                <label>{{ __('ស្ថិតនៅប្រទេស') }}<select name="country_id" required>
                    @foreach ($countries as $country)
                        <option value="{{ $country->id }}" @selected(old('country_id',$editing?->country_id)==$country->id)>{{ $country->name }} · {{ $country->english }}</option>
                    @endforeach
                </select></label>
            @endunless
            <div class="pair">
                <label>{{ __('ឈ្មោះជាភាសាខ្មែរ') }}<input name="name" required value="{{ old('name',$editing?->name) }}" @readonly($editing && (!$isCountry || $editing->name==='កម្ពុជា'))></label>
                <label>{{ __('ឈ្មោះជាភាសាអង់គ្លេស') }}<input name="english" required value="{{ old('english',$editing?->english) }}"></label>
            </div>
            @unless ($isCountry)
                <label>{{ __('កូដទីតាំង (ABC)') }}<input name="code" class="code-input" required maxlength="3" pattern="[a-zA-Z]{3}" value="{{ old('code',$editing?->code) }}" @readonly($editing)></label>
                <label>{{ __('ស្ថានីយ') }}<input name="terminal" required value="{{ old('terminal',$editing?->terminal) }}"></label>
                <label>{{ __('ស្ថានីយជាភាសាអង់គ្លេស') }}<input name="terminal_en" required value="{{ old('terminal_en',$editing?->terminal_en) }}"></label>
                <div class="pair">
                    <label>{{ __('រយៈទទឹង (Lat)') }}<input name="latitude" required type="number" min="-90" max="90" step="any" value="{{ old('latitude',$editing?->latitude) }}"></label>
                    <label>{{ __('រយៈបណ្ដោយ (Lng)') }}<input name="longitude" required type="number" min="-180" max="180" step="any" value="{{ old('longitude',$editing?->longitude) }}"></label>
                </div>
            @endunless
            <div class="form-actions">
                <button>{{ __('រក្សាទុក') }}</button>
                @if ($editing)<a href="{{ route('panel.'.$section) }}">{{ __('បោះបង់') }}</a>@endif
            </div>
        </form>
        <section class="card">
            <div class="toolbar list-tools">
                <label class="search">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.3-4.3 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg>
                    <input type="search" aria-label="{{ $isCountry ? __('ស្វែងរកប្រទេស') : __('ស្វែងរកទីតាំង') }}" placeholder="{{ $isCountry ? __('ស្វែងរកប្រទេស') : __('ស្វែងរកទីតាំង') }}…" oninput="for (const row of document.querySelectorAll('.place-entry')) row.hidden = !row.dataset.search.includes(this.value.trim().toLowerCase())">
                </label>
            </div>
            @foreach ($records as $record)
                @php($country = $isCountry ? $record : $countries->firstWhere('id',$record->country_id))
                <div @class(['entry', 'place-entry', 'editing' => $editing?->id === $record->id]) data-search="{{ mb_strtolower($record->name.' '.$record->english.' '.($record->code ?? '').' '.($record->terminal ?? '').' '.($record->terminal_en ?? '')) }}">
                    <span class="place-code">{{ $isCountry ? strtoupper(substr($record->english, 0, 2)) : $record->code }}</span>
                    <div>
                        <b>{{ $record->name }} <span>{{ $record->english }}</span></b>
                        @if ($isCountry)
                            <small>@php($places = $locations->where('country_id',$record->id)->count()){{ $places === 1 ? __('1 ទីតាំង') : __(':count ទីតាំង', ['count' => $places]) }}</small>
                        @else
                            <small class="terminal"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 10q0 5-8 12Q4 15 4 10a8 8 0 0 1 16 0 M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0"/></svg>{{ $record->terminal }}</small>
                        @endif
                    </div>
                    @unless ($isCountry)<span class="country-chip">{{ $country?->name }}</span>@endunless
                    <div class="row-actions">
                        <a class="icon-btn" href="{{ route('panel.'.$section,['edit'=>$record->id]) }}" aria-label="{{ __('កែប្រែ :name', ['name' => $record->english]) }}" title="{{ __('កែប្រែ') }}">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
                        </a>
                        <form method="post" action="{{ route('panel.remove',[$section,$record->id]) }}" onsubmit="return confirm(@js(__('តើអ្នកចង់លុបទិន្នន័យនេះមែនទេ?')))">
                            @csrf @method('DELETE')
                            <button class="remove icon-btn" aria-label="{{ __('លុប :name', ['name' => $record->english]) }}" title="{{ __('លុប') }}">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14 M10 11v5 M14 11v5"/></svg>
                            </button>
                        </form>
                    </div>
                </div>
            @endforeach
        </section>
    </div>
</x-admin-layout>
