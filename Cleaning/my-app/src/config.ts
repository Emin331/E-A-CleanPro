// Business details in ONE place — change them here and the whole site follows.

export const BUSINESS = {
    name: "E&A CleanPro",
    // shown on the page
    phoneDisplay: "+48 793 596 370",
    // used in tel: links (digits only, with country code)
    phoneLink: "+48793596370",
    city: "Warsaw",
    // the business time zone (must match TIME_ZONE on the server)
    timeZone: "Europe/Warsaw"
};

// How far ahead customers may book (the server enforces the same limit).
export const MAX_DAYS_AHEAD = 90;
