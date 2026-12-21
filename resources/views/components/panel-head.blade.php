@props(['eyebrow', 'title', 'lead' => null, 'count' => null, 'icon' => null])
<div class="page-head">
    @if ($icon)
        <span class="head-icon" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="{{ $icon }}"/></svg></span>
    @endif
    <div class="head-copy">
        <small class="eyebrow">{{ $eyebrow }}</small>
        <h1>{{ $title }}@if ($count !== null) <span class="count">{{ $count }}</span>@endif</h1>
        @if ($lead)<p>{{ $lead }}</p>@endif
    </div>
    @if ($slot->isNotEmpty())
        <div class="head-actions">{{ $slot }}</div>
    @endif
</div>
