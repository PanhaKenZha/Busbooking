{{-- Sign-in link for guests; for signed-in travellers a drop-down with their trips, settings and sign-out. --}}
@auth
    <details class="account-menu">
        <summary aria-label="{{ __('គណនី') }}">
            <span class="avatar" aria-hidden="true">{{ auth()->user()->initials() }}</span>
            <span class="who">{{ auth()->user()->name }}</span>
            <svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
        </summary>
        <div class="menu-panel">
            <p><b>{{ auth()->user()->name }}</b><small>{{ auth()->user()->email }}</small></p>
            <a href="{{ route('account.trips') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4z M15 5v14"/></svg>{{ __('ដំណើររបស់ខ្ញុំ') }}</a>
            <a href="{{ route('account.settings') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>{{ __('ការកំណត់គណនី') }}</a>
            @can('manage-tickets')
                <a href="{{ route('admin.tickets') }}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h7v9H3z M14 3h7v5h-7z M14 12h7v9h-7z M3 16h7v5H3z"/></svg>{{ __('ផ្ទាំងគ្រប់គ្រង') }}</a>
            @endcan
            <form method="post" action="{{ route('account.logout') }}">@csrf<button type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9"/></svg>{{ __('ចាកចេញ') }}</button></form>
        </div>
    </details>
@else
    <a class="sign-in" href="{{ route('account.login') }}">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0"/></svg>
        <span>{{ __('ចូលគណនី') }}</span>
    </a>
@endauth
