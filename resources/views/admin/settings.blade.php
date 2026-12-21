@use('App\PaymentMethod')
<x-admin-layout>
    @if ($payments)
        @php($active = config('nhatrip.methods'))
        <x-panel-head eyebrow="{{ __('ការកំណត់ · ការទូទាត់') }}" title="{{ __('គ្រប់គ្រងការទូទាត់') }}"
            lead="{{ __('ជ្រើសវិធីបង់ប្រាក់ដែលអ្នកដំណើរឃើញនៅពេលកក់ និងតាមដានប្រាក់ដែលបានទទួល។') }}"
            icon="M3 5h18v14H3z M3 10h18 M6 15h4">
            <a class="btn ghost" href="{{ route('admin.tickets',['status'=>'pending']) }}">{{ __('សំបុត្ររង់ចាំទូទាត់ ›') }}</a>
        </x-panel-head>
        <section class="stats mini-stats">
            <div class="card"><small>{{ __('ប្រាក់បានទទួល') }}</small><strong>{{ number_format($totals->sum('amount')) }} ៛</strong></div>
            <div class="card"><small>{{ __('សំបុត្របានបង់') }}</small><strong>{{ number_format($totals->sum('paid')) }} <span>/ {{ number_format($totals->sum('tickets')) }}</span></strong></div>
            <div class="card"><small>{{ __('វិធីបង់ប្រាក់កំពុងបើក') }}</small><strong>{{ count($active) }} <span>/ {{ count(PaymentMethod::cases()) }}</span></strong></div>
        </section>
        <form class="card editor wide" method="post" action="{{ route('panel.payments.save') }}">
            @csrf
            <h2>
                <span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 5h18v14H3z M3 10h18 M6 15h4"/></svg></span>
                <span>{{ __('វិធីបង់ប្រាក់នៅពេលកក់') }}<small>{{ __('បិទ ឬបើកដោយចុចលើកាត') }}</small></span>
            </h2>
            <p class="warning">{{ __('ការទូទាត់តាមអ៊ីនធឺណិតជាការសាកល្បង។ មិនមានការកាត់ប្រាក់ ឬផ្ទៀងផ្ទាត់ពីធនាគារទេ។') }}</p>
            <div class="method-grid">
                @foreach (PaymentMethod::cases() as $method)
                    @php($total=$totals->get($method->value))
                    @php($tickets=$total?->tickets ?? 0)
                    <label class="method-card">
                        <span class="method-top">
                            <span class="method-logo"><img src="{{ asset('partners/'.$method->logos()[0]) }}" width="44" height="32" alt=""></span>
                            <span><b>{{ $method->label() }}</b><small>{{ $method->paysNow()?__('បង់តាមអនឡាញ · សាកល្បង'):__('សាច់ប្រាក់នៅបញ្ជរ') }}</small></span>
                            <input type="checkbox" role="switch" name="methods[]" value="{{ $method->value }}" aria-label="{{ $method->label() }}" @checked(in_array($method->value,$active,true))>
                        </span>
                        <span class="meter" aria-hidden="true"><i style="width:{{ $tickets ? round(($total->paid / $tickets) * 100) : 0 }}%"></i></span>
                        <span class="method-figures">
                            <span>{{ __(':paid / :tickets សំបុត្របានបង់', ['paid' => $total?->paid ?? 0, 'tickets' => $tickets]) }}</span>
                            <b>{{ number_format($total?->amount??0) }} ៛</b>
                        </span>
                    </label>
                @endforeach
            </div>
            <p class="hint">{{ __('បានបង់ / សំបុត្រសកម្មទាំងអស់។ ចំនួនទឹកប្រាក់គិតតែសំបុត្រដែលមានតម្លៃបានកត់ត្រា។') }}</p>
            <div class="form-actions">
                <button>{{ __('រក្សាទុក') }}</button>
            </div>
        </form>
    @else
        <x-panel-head eyebrow="{{ __('ការកំណត់ · ម៉ាក') }}" title="{{ __('រូបសញ្ញា និងពណ៌') }}"
            lead="{{ __('ឈ្មោះ រូបសញ្ញា និងពណ៌ចម្បងដែលអ្នកដំណើរឃើញនៅលើគេហទំព័រ និងសំបុត្រ។') }}"
            icon="M3 4h18v16H3z M3 17l6-6 5 5 3-3 4 4 M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0" />
        <div class="workspace brand-workspace">
            <form class="card editor" method="post" enctype="multipart/form-data" action="{{ route('panel.branding.save') }}" id="brandForm">
                @csrf
                <h2>
                    <span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></span>
                    <span>{{ __('អត្តសញ្ញាណម៉ាក') }}</span>
                </h2>
                <label>{{ __('ឈ្មោះក្រុមហ៊ុន') }}<input name="brand" required maxlength="40" value="{{ old('brand',config('nhatrip.brand')) }}" oninput="document.querySelector('#previewName').textContent=this.value||'—'"></label>
                <label>{{ __('ពណ៌ចម្បង') }}
                    <span class="color-field">
                        <input type="color" name="color" value="{{ config('nhatrip.color') }}" required>
                        <output>{{ strtoupper(config('nhatrip.color')) }}</output>
                    </span>
                </label>
                <div class="swatches" role="group" aria-label="{{ __('ពណ៌ណែនាំ') }}">
                    @foreach (['#1d3d8f','#ee5b00','#06bc6d','#0e9fb5','#c2185b','#6d3fc9','#111827'] as $swatch)
                        <button type="button" class="swatch" style="--swatch:{{ $swatch }}" data-swatch="{{ $swatch }}" aria-label="{{ $swatch }}" title="{{ $swatch }}"></button>
                    @endforeach
                </div>
                <label class="drop">
                    <input name="logo" type="file" accept="image/png,image/jpeg,image/webp">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3 M7 8l5-5 5 5 M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/></svg>
                    <b>{{ __('ផ្ទុករូបសញ្ញាថ្មី') }}</b>
                    <small>PNG, JPG, WebP · 256 KB · 1024 × 1024</small>
                </label>
                <label class="switch-row"><input name="reset_logo" value="1" type="checkbox" role="switch"><span><b>{{ __('ប្រើរូបសញ្ញាដើមវិញ') }}</b><small>{{ __('លុបរូបសញ្ញាដែលបានផ្ទុក') }}</small></span></label>
                <div class="form-actions"><button>{{ __('រក្សាទុក') }}</button></div>
            </form>
            <section class="card brand-preview" style="--pick:{{ config('nhatrip.color') }}" aria-label="{{ __('មើលជាមុន') }}">
                <small class="eyebrow">{{ __('មើលជាមុន · គេហទំព័រ') }}</small>
                <div class="mock-site">
                    <div class="mock-bar"><x-brand tone="dark" /><span></span><span></span></div>
                    <div class="mock-body">
                        <b id="previewName">{{ config('nhatrip.brand') }}</b>
                        <p>{{ __('ភ្នំពេញ → សៀមរាប · 07:00') }}</p>
                        <span class="mock-seats">@for ($i = 0; $i < 10; $i++)<i @class(['on' => in_array($i, [3, 4])])></i>@endfor</span>
                        <span class="mock-button">{{ __('កក់សំបុត្រ') }}</span>
                    </div>
                </div>
                <p class="hint">{{ __('ពណ៌ចម្បងប្រើលើប៊ូតុង កៅអីដែលបានជ្រើស និងតំណភ្ជាប់នៅលើគេហទំព័រ។ ផ្ទាំងគ្រប់គ្រងប្រើពណ៌រូបសញ្ញាដើមជានិច្ច។') }}</p>
            </section>
        </div>
        <script>
            {
                const form = document.querySelector('#brandForm');
                const color = form.querySelector('[name=color]');
                const paint = () => {
                    form.querySelector('.color-field output').textContent = color.value.toUpperCase();
                    document.querySelector('.brand-preview').style.setProperty('--pick', color.value);
                    for (const swatch of form.querySelectorAll('[data-swatch]')) swatch.setAttribute('aria-pressed', swatch.dataset.swatch === color.value);
                };
                color.addEventListener('input', paint);
                for (const swatch of form.querySelectorAll('[data-swatch]')) swatch.addEventListener('click', () => { color.value = swatch.dataset.swatch; paint(); });
                form.querySelector('[name=logo]').addEventListener('change', event => {
                    form.querySelector('.drop b').textContent = event.target.files[0]?.name ?? @js(__('ផ្ទុករូបសញ្ញាថ្មី'));
                });
                paint();
            }
        </script>
    @endif
</x-admin-layout>
