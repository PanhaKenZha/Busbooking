@use('App\DiscountType')
<x-admin-layout>
    <x-panel-head eyebrow="{{ __('ប្រតិបត្តិការ · គូប៉ុង') }}" title="{{ __('គូប៉ុងបញ្ចុះតម្លៃ') }}" :count="$coupons->count()"
        lead="{{ __('បង្កើតកូដបញ្ចុះតម្លៃ កំណត់រយៈពេល និងចំនួនដងដែលអ្នកដំណើរអាចប្រើបាន។') }}"
        icon="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 7.5h.01">
        @if ($editing)<a class="btn ghost" href="{{ route('panel.coupons') }}">{{ __('+ គូប៉ុងថ្មី') }}</a>@endif
    </x-panel-head>
    <section class="stats coupon-stats">
        @foreach ([
            [__('គូប៉ុងកំពុងដំណើរការ'), number_format($counts['active']), 'paid', 'M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 7.5h.01'],
            [__('ចំនួនដងដែលបានប្រើ'), number_format($counts['used']), 'open', 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14'],
            [__('ទឹកប្រាក់បានបញ្ចុះ'), number_format($counts['discount']).' ៛', 'pending', 'M12 2v20 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6'],
        ] as [$title, $value, $tone, $icon])
            <div class="card {{ $tone }}">
                <span class="stat-symbol" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="{{ $icon }}"/></svg></span>
                {{ $title }}<strong>{{ $value }}</strong>
            </div>
        @endforeach
    </section>
    <div class="workspace">
        <form class="card editor" method="post" action="{{ route('panel.coupons.save', $editing?->id) }}">
            @csrf
            <h2>
                <span class="editor-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="{{ $editing ? 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z' : 'M12 5v14M5 12h14' }}"/></svg></span>
                <span>{{ $editing ? __('កែប្រែគូប៉ុង') : __('បង្កើតគូប៉ុងថ្មី') }}</span>
            </h2>
            <label>{{ __('កូដគូប៉ុង') }}
                <span class="code-field">
                    <input name="code" id="couponCode" required maxlength="32" pattern="[A-Za-z0-9\-]{3,32}" value="{{ old('code', $editing?->code ?? $suggested) }}" autocomplete="off">
                    <button type="button" class="generate" onclick="generateCoupon()">
                        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12a9 9 0 1 1-3-6.7L21 8 M21 3v5h-5"/></svg>{{ __('បង្កើតកូដ') }}
                    </button>
                </span>
            </label>
            <label>{{ __('ការពិពណ៌នា') }}<input name="description" maxlength="120" value="{{ old('description', $editing?->description) }}" placeholder="{{ __('ឧ. ប្រូម៉ូសិនបុណ្យចូលឆ្នាំខ្មែរ') }}"></label>
            <div class="pair">
                <label>{{ __('ប្រភេទបញ្ចុះ') }}<select name="type" id="couponType">
                    @foreach (DiscountType::cases() as $type)
                        <option value="{{ $type->value }}" @selected(old('type', $editing?->type->value ?? 'percent') === $type->value)>{{ $type->label() }}</option>
                    @endforeach
                </select></label>
                <label>{{ __('តម្លៃបញ្ចុះ') }}<input type="number" name="value" id="couponValue" min="1" required value="{{ old('value', $editing?->value ?? 10) }}"></label>
            </div>
            <div class="pair">
                <label>{{ __('តម្លៃកក់អប្បបរមា (៛)') }}<input type="number" name="minimum_fare" min="0" step="1000" value="{{ old('minimum_fare', $editing?->minimum_fare ?? 0) }}"></label>
                <label>{{ __('ប្រើបានអតិបរមា') }}<input type="number" name="max_uses" min="1" value="{{ old('max_uses', $editing?->max_uses) }}" placeholder="{{ __('គ្មានកំណត់') }}"></label>
            </div>
            <div class="pair">
                <label>{{ __('ចាប់ផ្ដើម') }}<input type="date" name="starts_on" value="{{ old('starts_on', $editing?->starts_on?->toDateString()) }}"></label>
                <label>{{ __('ផុតកំណត់') }}<input type="date" name="ends_on" value="{{ old('ends_on', $editing?->ends_on?->toDateString()) }}"></label>
            </div>
            <label class="switch-row"><input type="checkbox" role="switch" name="active" value="1" @checked(old('active', $editing?->active ?? true))><span><b>{{ __('ដំណើរការ') }}</b><small>{{ __('អ្នកដំណើរអាចប្រើកូដនេះនៅពេលទូទាត់') }}</small></span></label>
            <div class="coupon-ticket" aria-hidden="true">
                <span>{{ __('បញ្ចុះ') }}</span><b id="couponOffer"></b><code id="couponPreview"></code>
            </div>
            <div class="form-actions">
                <button>{{ $editing ? __('រក្សាទុកការកែប្រែ') : __('បង្កើតគូប៉ុង') }}</button>
                @if ($editing)<a href="{{ route('panel.coupons') }}">{{ __('បោះបង់') }}</a>@endif
            </div>
        </form>
        <section class="card">
            <div class="list-head"><b>{{ __('គូប៉ុងទាំងអស់') }}</b><small>{{ $coupons->count() === 1 ? __('1 គូប៉ុង') : __(':count គូប៉ុង', ['count' => $coupons->count()]) }}</small></div>
            @forelse ($coupons as $coupon)
                @php($status = match (true) {
                    ! $coupon->active => ['cancelled', __('បានផ្អាក')],
                    $coupon->ends_on !== null && today()->greaterThan($coupon->ends_on) => ['cancelled', __('ផុតកំណត់ហើយ')],
                    $coupon->max_uses !== null && $coupon->used >= $coupon->max_uses => ['pending', __('ប្រើអស់')],
                    $coupon->starts_on !== null && today()->lessThan($coupon->starts_on) => ['pending', __('មិនទាន់ចាប់ផ្ដើម')],
                    default => ['paid', __('ដំណើរការ')],
                })
                <div @class(['entry', 'coupon-entry', 'editing' => $editing?->is($coupon)])>
                    <span class="coupon-chip">{{ $coupon->code }}</span>
                    <div>
                        <b>{{ $coupon->offer() }}@if ($coupon->minimum_fare) · {{ __('ពី :amount ៛', ['amount' => number_format($coupon->minimum_fare)]) }}@endif</b>
                        <small>{{ $coupon->description ?: __('គ្មានការពិពណ៌នា') }} · {{ __('ប្រើ :used/:max', ['used' => $coupon->used, 'max' => $coupon->max_uses ?? '∞']) }}
                            @if ($coupon->ends_on) · {{ __('ដល់ :date', ['date' => $coupon->ends_on->format('d/m/Y')]) }}@endif
                            @if ($given->get($coupon->code)) · {{ __('បញ្ចុះ :amount ៛', ['amount' => number_format($given->get($coupon->code))]) }}@endif</small>
                    </div>
                    <span class="badge {{ $status[0] }}">{{ $status[1] }}</span>
                    <div class="row-actions">
                        <a class="icon-btn" href="{{ route('panel.coupons', ['edit' => $coupon->id]) }}" aria-label="{{ __('កែប្រែ :name', ['name' => $coupon->code]) }}" title="{{ __('កែប្រែ') }}">
                            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>
                        </a>
                        <form method="post" action="{{ route('panel.coupons.remove', $coupon) }}" onsubmit="return confirm(@js(__('លុបគូប៉ុង :code មែនទេ?', ['code' => $coupon->code])))">
                            @csrf @method('DELETE')
                            <button class="remove icon-btn" aria-label="{{ __('លុប :name', ['name' => $coupon->code]) }}" title="{{ __('លុប') }}">
                                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18 M8 6V4h8v2 M6 6l1 14h10l1-14 M10 11v5 M14 11v5"/></svg>
                            </button>
                        </form>
                    </div>
                </div>
            @empty
                <div class="empty-state">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z M7.5 7.5h.01"/></svg>
                    <b>{{ __('មិនទាន់មានគូប៉ុងទេ') }}</b><small>{{ __('បង្កើតគូប៉ុងដំបូងនៅខាងឆ្វេង។') }}</small>
                </div>
            @endforelse
        </section>
    </div>
    <script>
        // A readable random code without look-alike characters (0/O, 1/I/L).
        function generateCoupon() {
            const letters = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
            const random = crypto.getRandomValues(new Uint32Array(6));
            document.querySelector('#couponCode').value = 'NHA-' + [...random].map(n => letters[n % letters.length]).join('');
            paintCoupon();
        }
        function paintCoupon() {
            const type = document.querySelector('#couponType').value;
            const value = Number(document.querySelector('#couponValue').value) || 0;
            document.querySelector('#couponOffer').textContent = type === 'percent' ? value + '%' : value.toLocaleString('en-US') + ' ៛';
            document.querySelector('#couponPreview').textContent = document.querySelector('#couponCode').value.toUpperCase() || '—';
        }
        for (const id of ['#couponCode', '#couponType', '#couponValue']) document.querySelector(id).addEventListener('input', paintCoupon);
        paintCoupon();
    </script>
</x-admin-layout>
