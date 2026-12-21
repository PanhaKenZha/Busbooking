{{-- Brand colours taken from the logo, the saved light or dark mode, and the favicon. --}}
<style>:root{--brand:{{ config('nhatrip.color') }};--brand-2:color-mix(in srgb,var(--brand),#03143b 38%);--brand-dark:color-mix(in srgb,var(--brand),#03143b 45%);--brand-soft:color-mix(in srgb,var(--brand) 10%,white);--accent:#ee5b00;--logo-navy:#03143b;--logo-orange:#ee5b00}</style>
<meta name="color-scheme" content="light dark">
<script>document.documentElement.dataset.theme = localStorage.getItem('nhatrip-theme') ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');</script>
<link rel="icon" type="image/png" href="{{ config('nhatrip.custom_logo') ? config('nhatrip.logo') : '/assets/nhatrip/favicon-64.png' }}">
