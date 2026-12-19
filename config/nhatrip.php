<?php

/*
|--------------------------------------------------------------------------
| NhaTrip network
|--------------------------------------------------------------------------
|
| Cities served, the terminal used in each, and the routes between them
| with their scheduled journey time in minutes. TripSeeder turns every
| route (in both directions) into a daily timetable of minivans, day buses
| and night sleepers.
|
*/

return [

    'riel_per_dollar' => 4100,

    /*
     * Khmer name => [English name, three-letter code, terminal, terminal in English].
     */
    'cities' => [
        'ភ្នំពេញ' => ['Phnom Penh', 'PNH', 'ស្ថានីយផ្សារធំថ្មី', 'Central Market Terminal'],
        'សៀមរាប' => ['Siem Reap', 'REP', 'ស្ថានីយផ្សារចាស់', 'Old Market Terminal'],
        'ព្រះសីហនុ' => ['Sihanoukville', 'KOS', 'ស្ថានីយផ្សារលើ', 'Phsar Leu Terminal'],
        'កំពត' => ['Kampot', 'KMT', 'ស្ថានីយរង្វង់មូលធូរេន', 'Durian Roundabout Terminal'],
        'កែប' => ['Kep', 'KEP', 'ស្ថានីយផ្សារក្ដាម', 'Crab Market Terminal'],
        'បាត់ដំបង' => ['Battambang', 'BBM', 'ស្ថានីយផ្សារណាត់', 'Phsar Nath Terminal'],
        'កោះកុង' => ['Koh Kong', 'KKZ', 'ស្ថានីយផ្សារដងទង់', 'Dong Tung Market Terminal'],
        'កំពង់ចាម' => ['Kampong Cham', 'KCM', 'ស្ថានីយស្ពានគីហ្សូណា', 'Kizuna Bridge Terminal'],
        'ក្រចេះ' => ['Kratie', 'KTI', 'ស្ថានីយមាត់ទន្លេ', 'Riverside Terminal'],
        'ស្ទឹងត្រែង' => ['Stung Treng', 'TNX', 'ស្ថានីយផ្សារស្ទឹងត្រែង', 'Stung Treng Market Terminal'],
        'មណ្ឌលគិរី' => ['Mondulkiri', 'MDK', 'ស្ថានីយផ្សារសែនមនោរម្យ', 'Sen Monorom Market Terminal'],
        'រតនគិរី' => ['Ratanakiri', 'RBE', 'ស្ថានីយផ្សារបានលុង', 'Banlung Market Terminal'],
        'ប៉ោយប៉ែត' => ['Poipet', 'PPT', 'ស្ថានីយផ្សារប៉ោយប៉ែត', 'Poipet Market Terminal'],
        'ប៉ាក់សេ' => ['Pakse', 'PKZ', 'ស្ថានីយឡានក្រុងភាគខាងត្បូង', 'Southern Bus Terminal'],
        'ហូជីមិញ' => ['Ho Chi Minh City', 'SGN', 'ស្ថានីយផ្សារបេនថាញ់', 'Ben Thanh Market Terminal'],
        'ហាទៀង' => ['Ha Tien', 'HTN', 'ស្ថានីយឡានក្រុងហាទៀង', 'Ha Tien Bus Terminal'],
    ],

    /*
     * Khmer name => [latitude, longitude] of each city's terminal, for the
     * live map.
     */
    'coordinates' => [
        'ភ្នំពេញ' => [11.5696, 104.9210],
        'សៀមរាប' => [13.3561, 103.8556],
        'ព្រះសីហនុ' => [10.6267, 103.5230],
        'កំពត' => [10.6110, 104.1810],
        'កែប' => [10.4858, 104.3170],
        'បាត់ដំបង' => [13.1027, 103.1982],
        'កោះកុង' => [11.6170, 102.9840],
        'កំពង់ចាម' => [11.9930, 105.4600],
        'ក្រចេះ' => [12.4880, 106.0190],
        'ស្ទឹងត្រែង' => [13.5259, 105.9683],
        'មណ្ឌលគិរី' => [12.4550, 107.1880],
        'រតនគិរី' => [13.7400, 106.9840],
        'ប៉ោយប៉ែត' => [13.6580, 102.5640],
        'ប៉ាក់សេ' => [15.1150, 105.8130],
        'ហូជីមិញ' => [10.7720, 106.6980],
        'ហាទៀង' => [10.3840, 104.4880],
    ],

    /*
     * Cities across a border, with their country: their routes carry a
     * visa-and-border surcharge. NhaTrip crosses into Laos and Vietnam only.
     */
    'abroad' => [
        'ប៉ាក់សេ' => 'ឡាវ',
        'ហូជីមិញ' => 'វៀតណាម',
        'ហាទៀង' => 'វៀតណាម',
    ],

    /*
     * [from, to, minutes] — each route also runs in the opposite direction.
     */
    'routes' => [
        ['ភ្នំពេញ', 'សៀមរាប', 360],
        ['ភ្នំពេញ', 'ព្រះសីហនុ', 240],
        ['ភ្នំពេញ', 'កំពត', 180],
        ['ភ្នំពេញ', 'កែប', 210],
        ['ភ្នំពេញ', 'បាត់ដំបង', 330],
        ['ភ្នំពេញ', 'កោះកុង', 330],
        ['ភ្នំពេញ', 'កំពង់ចាម', 150],
        ['ភ្នំពេញ', 'ក្រចេះ', 330],
        ['ភ្នំពេញ', 'ស្ទឹងត្រែង', 420],
        ['ភ្នំពេញ', 'មណ្ឌលគិរី', 390],
        ['ភ្នំពេញ', 'រតនគិរី', 600],
        ['ភ្នំពេញ', 'ប៉ោយប៉ែត', 450],
        ['ភ្នំពេញ', 'ប៉ាក់សេ', 720],
        ['ភ្នំពេញ', 'ហូជីមិញ', 420],
        ['ភ្នំពេញ', 'ហាទៀង', 300],
        ['សៀមរាប', 'បាត់ដំបង', 180],
        ['សៀមរាប', 'ប៉ោយប៉ែត', 180],
        ['សៀមរាប', 'ព្រះសីហនុ', 600],
        ['សៀមរាប', 'ប៉ាក់សេ', 600],
        ['សៀមរាប', 'ហូជីមិញ', 780],
        ['កំពត', 'កែប', 30],
        ['កំពត', 'ព្រះសីហនុ', 120],
        ['កំពត', 'ហាទៀង', 120],
        ['កែប', 'ហាទៀង', 75],
        ['ព្រះសីហនុ', 'កោះកុង', 240],
        ['ក្រចេះ', 'ស្ទឹងត្រែង', 150],
        ['ក្រចេះ', 'រតនគិរី', 270],
        ['ក្រចេះ', 'មណ្ឌលគិរី', 240],
        ['ស្ទឹងត្រែង', 'ប៉ាក់សេ', 270],
    ],

    /*
     * Routes offered as one-tap shortcuts on the search page.
     */
    'popular' => [
        ['ភ្នំពេញ', 'សៀមរាប'],
        ['ភ្នំពេញ', 'ព្រះសីហនុ'],
        ['ភ្នំពេញ', 'កំពត'],
        ['សៀមរាប', 'បាត់ដំបង'],
        ['ភ្នំពេញ', 'ហូជីមិញ'],
        ['ភ្នំពេញ', 'ប៉ាក់សេ'],
    ],

    /*
     * Ways to pay the conductor when boarding, shown in the footer:
     * [name, what it is, logo file in public/partners]. Only list
     * partners NhaTrip really works with, and use logos with permission.
     */
    'payment_partners' => [
        ['ABA Pay', 'ធនាគារ', 'aba.webp'],
        ['ACLEDA', 'ធនាគារ', 'acleda.webp'],
        ['Wing Bank', 'ធនាគារ', 'wing.svg'],
        ['KHQR', 'ស្កេន QR ជាតិ', 'khqr.svg'],
        ['Visa', 'កាតធនាគារ', 'visa.svg'],
        ['Mastercard', 'កាតធនាគារ', 'mastercard.svg'],
        ['សាច់ប្រាក់', 'រៀល ឬដុល្លារ', 'cash.svg'],
    ],

    /*
     * Languages the site can be read in: code => name in that language.
     */
    'languages' => [
        'km' => 'ខ្មែរ',
        'en' => 'English',
    ],

];
