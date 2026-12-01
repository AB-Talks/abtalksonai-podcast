/**
 * The one source for guest cards: names, designations, portraits and display order. Used by the homepage
 * "Conversations with Global Leaders" strip, the Join Us guest strip and the Conversations default order.
 * Designations are only those supplied or already on the site.
 */
export type FeaturedGuest={
 name:string;
 note?:string;
 /** Portrait key for portraitSrc(); guests without one show their initials. */
 photo?:string;
 /** Which part of the portrait to keep when a card crops it. */
 position?:string;
 /** Missing when no conversation has been supplied: the card is then shown but not clickable. */
 episodeId?:string;
};

/** The requested display sequence. */
export const featuredGuests:FeaturedGuest[]=[
 {name:'Amit Patel',note:'Co-Founder, Owl Ventures',photo:'amit',position:'50% 8%'},
 {name:'Pranav Pai',note:'Managing Partner & CIO, 3one4 Capital',photo:'pranav',episodeId:'OmSfxSfBE6I'},
 {name:'Dr. Aniruddha Malpani',note:'Founder & Angel Investor, Malpani Ventures',photo:'malpani',episodeId:'Z-SfLBIK87U'},
 {name:'Navisha Prabhakar',note:'Regional Head, Google',photo:'navisha',episodeId:'8hxy1D-lht8'},
 {name:'Sunil Grover',note:'Managing Partner, G2C Ventures',photo:'sunil',episodeId:'m19dviOKDbk'},
 {name:'Kevin Surace',note:'Inventor, Entrepreneur, six-time CEO',photo:'kevin',episodeId:'B2roTlSVjhI'},
 {name:'John Straw',note:'Investor and Advisor',photo:'john',position:'50% 12%',episodeId:'imGYBKye9Mw'},
 {name:'Prof. Dr. Kathrin Kind',note:'World Economic Forum GFC Member',photo:'kathrin',episodeId:'6ZsgA6UvOFk'},
 {name:'Stefano Ferrara',note:'Co-founder, VenturOS · Investor',photo:'stefano',episodeId:'S8bp9Axa0EI'},
 {name:'Dr. Manish Gupta',note:'Founder',photo:'manish',episodeId:'xrg3Pl1RbsU'},
 {name:'David Brown',note:'AI Therapist and AI Investor',photo:'david',position:'50% 30%',episodeId:'fYXAbtHbYuk'},
];

/** Guests already on the card strips who are not part of the requested sequence; they follow it. */
export const otherGuests:FeaturedGuest[]=[
 {name:'Shlok Gupta',note:'Influencer',photo:'shlok',episodeId:'Wtr2BVEFfrI'},
];

export const guestCards=[...featuredGuests,...otherGuests];

export const guestInitials=(name:string)=>name.replace(/^(Prof\.\s*|Dr\.\s*)+/g,'').split(/\s+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('');
