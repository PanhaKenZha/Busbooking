<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\App;
use Symfony\Component\HttpFoundation\Response;

/**
 * Reads the page in the traveller's chosen language. Picking one with
 * ?lang= remembers it for the rest of the visit.
 */
class SetLocale
{
    /**
     * Handle an incoming request.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $languages = array_keys(config('nhatrip.languages'));
        $chosen = $request->query('lang');

        if (is_string($chosen) && in_array($chosen, $languages, true)) {
            $request->session()->put('locale', $chosen);
        }

        $locale = $request->session()->get('locale', config('app.locale'));
        App::setLocale(in_array($locale, $languages, true) ? $locale : config('app.locale'));

        return $next($request);
    }
}
