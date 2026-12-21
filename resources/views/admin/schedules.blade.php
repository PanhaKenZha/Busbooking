@use('App\VehicleType')
@use('App\Place')
@php($cities=config('nhatrip.cities'))
@php($filtered=collect($filters)->filter()->isNotEmpty())
<x-admin-layout>
    <x-panel-head eyebrow="{{ __('ប្រតិបត្តិការ · ផ្លូវ') }}" title="{{ __('ជើងរថយន្ត និងតម្លៃ') }}" :count="number_format($trips->total())"
        lead="{{ __('កំណត់ម៉ោងចេញ រយៈពេល តម្លៃ និងបើក ឬផ្អាកការលក់សំបុត្រ។') }}"
        icon="M7 6h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h11 M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0 M18 18l3 2-3 2">
        @if ($editing)<a class="btn ghost" href="{{ route('panel.routes') }}">{{ __('+ បន្ថែមជើងថ្មី') }}</a>@endif
    </x-panel-head>
    <div class="workspace">
        <form class="card editor" method="post" action="{{ route('panel.routes.save',$editing?->id) }}">
            @csrf
            <h2>
                <span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="{{ $editing ? 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' : 'M12 5v14M5 12h14' }}"/></svg></span>
                <span>{{ $editing?__('កែប្រែជើងរថយន្ត'):__('បន្ថែមជើងរថយន្ត') }}@if ($editing)<small>{{ $editing->code }}</small>@endif</span>
            </h2>
            @if ($locked)<p class="warning">{{ __('មានសំបុត្ររួចហើយ។ អាចកែប្រែតែតម្លៃថ្មី និងស្ថានភាពលក់ប៉ុណ្ណោះ។') }}</p>@endif
            <div class="pair">
                @foreach (['origin'=>__('ចេញពី'),'destination'=>__('ទៅកាន់')] as $key=>$label)
                    <label>{{ $label }}<select name="{{ $key }}" required>
                        <option value="">{{ __('ជ្រើសរើសទីតាំង') }}</option>
                        @foreach ($cities as $city=>$details)
                            @if (!$locked || $editing->$key===$city)
                                <option @selected(old($key,$editing?->$key)===$city) value="{{ $city }}">{{ $city }} · {{ $details[1] }}</option>
                            @endif
                        @endforeach
                    </select></label>
                @endforeach
            </div>
            <fieldset class="vehicle-pick">
                <legend>{{ __('យានយន្ត') }}</legend>
                @foreach (VehicleType::cases() as $vehicle)
                    @if (!$locked || $editing->vehicle===$vehicle)
                        <label>
                            <input type="radio" name="vehicle" required value="{{ $vehicle->value }}" @checked(old('vehicle',$editing?->vehicle->value ?? VehicleType::Sleeper->value)===$vehicle->value)>
                            <span><b>{{ $vehicle->label() }}</b><small>{{ __(':count :noun', ['count' => $vehicle->capacity(), 'noun' => $vehicle->seatNoun()]) }}</small></span>
                        </label>
                    @endif
                @endforeach
            </fieldset>
            <div class="pair">
                <label>{{ __('ម៉ោងចេញរាល់ថ្ងៃ') }}<input name="departs_at" type="time" required value="{{ old('departs_at',$editing?->time()) }}" @readonly($locked)></label>
                <label>{{ __('រយៈពេល (នាទី)') }}<input name="duration_minutes" type="number" min="1" max="1440" required value="{{ old('duration_minutes',$editing?->duration_minutes) }}" @readonly($locked)></label>
            </div>
            <label>{{ __('តម្លៃសំបុត្រ') }}<span class="affix"><input type="number" name="fare" required min="1" value="{{ old('fare',$editing?->fare) }}"><i>{{ __('៛') }}</i></span></label>
            <input name="on_sale" type="hidden" value="0">
            <label class="switch-row"><input name="on_sale" type="checkbox" role="switch" value="1" @checked(old('on_sale',$editing?->on_sale??true))><span><b>{{ __('បើកលក់សំបុត្រ') }}</b><small>{{ __('បិទដើម្បីលាក់ជើងនេះពីគេហទំព័រ') }}</small></span></label>
            <div class="form-actions">
                <button>{{ $editing ? __('រក្សាទុកការកែប្រែ') : __('បន្ថែមជើងរថយន្ត') }}</button>
                <a href="{{ route('panel.routes') }}">{{ $editing ? __('បោះបង់') : __('សម្អាត') }}</a>
            </div>
        </form>
        <section class="card">
            <form class="toolbar list-tools">
                @foreach (['from'=>__('ចេញពី'),'to'=>__('ទៅកាន់')] as $key=>$title)
                    <select name="{{ $key }}" aria-label="{{ $title }}"><option value="">{{ $title }} · {{ __('ទាំងអស់') }}</option>
                    @foreach ($cities as $city=>$details)<option @selected(($filters[$key]??null)===$city)>{{ $city }}</option>@endforeach
                    </select>
                @endforeach
                <select name="vehicle" aria-label="{{ __('យានយន្ត') }}"><option value="">{{ __('យានយន្តទាំងអស់') }}</option>
                    @foreach (VehicleType::cases() as $vehicle)<option value="{{ $vehicle->value }}" @selected(($filters['vehicle']??'')===$vehicle->value)>{{ $vehicle->label() }}</option>@endforeach
                </select>
                <label class="search">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 21l-4.3-4.3 M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0"/></svg>
                    <input name="code" aria-label="{{ __('លេខជើង') }}" placeholder="{{ __('លេខជើង') }}" value="{{ $filters['code']??'' }}">
                </label>
                <button>{{ __('ស្វែងរក') }}</button>
                @if ($filtered)<a class="clear" href="{{ route('panel.routes') }}">{{ __('សម្អាត') }}</a>@endif
            </form>
            @forelse ($trips as $trip)
                <div @class(['entry', 'route-entry', 'editing' => $editing?->is($trip), 'paused' => ! $trip->on_sale])>
                    <time class="depart">{{ $trip->time() }}</time>
                    <div class="route-line">
                        <span><b>{{ $cities[$trip->origin][1] ?? '' }}</b><small>{{ Place::name($trip->origin) }}</small></span>
                        <i aria-hidden="true"><small>{{ $trip->durationLabel() }}</small></i>
                        <span><b>{{ $cities[$trip->destination][1] ?? '' }}</b><small>{{ Place::name($trip->destination) }}</small></span>
                    </div>
                    <div class="route-meta">
                        <span class="vehicle-chip {{ $trip->vehicle->value }}">{{ $trip->vehicle->label() }}</span>
                        <small>{{ $trip->code }}</small>
                    </div>
                    <b class="fare">{{ number_format($trip->fare) }} ៛</b>
                    <span class="badge {{ $trip->on_sale ? 'paid' : 'cancelled' }}">{{ $trip->on_sale ? __('កំពុងលក់') : __('ផ្អាកលក់') }}</span>
                    <a class="icon-btn" href="{{ route('panel.routes', ['edit'=>$trip->id]+request()->only('from','to','vehicle','code','page')) }}" aria-label="{{ __('កែប្រែ :name', ['name' => $trip->code]) }}" title="{{ __('កែប្រែ') }}">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
                    </a>
                </div>
            @empty
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6h10a4 4 0 0 1 0 8H7a3 3 0 0 0 0 6h11 M7 6a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0"/></svg>
                    <b>{{ __('រកមិនឃើញជើងរថយន្ត') }}</b><small>{{ __('សាកល្បងតម្រងផ្សេង ឬបន្ថែមជើងថ្មីនៅខាងឆ្វេង។') }}</small>
                </div>
            @endforelse
            @if ($trips->hasPages())
                <footer class="pager">
                    @if ($trips->previousPageUrl())<a href="{{ $trips->previousPageUrl() }}" rel="prev">{{ __('‹ មុន') }}</a>@endif
                    <span>{{ $trips->currentPage() }} / {{ $trips->lastPage() }}</span>
                    @if ($trips->nextPageUrl())<a href="{{ $trips->nextPageUrl() }}" rel="next">{{ __('បន្ទាប់ ›') }}</a>@endif
                </footer>
            @endif
        </section>
    </div>
</x-admin-layout>
