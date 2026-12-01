/**
 * Landmark photograph for each country pin on the Global Reach map. Photos are from Wikimedia Commons;
 * their licences require the credit shown in the pin's card (see public/assets/landmarks/CREDITS.md).
 */
export type Landmark={name:string;image:string;/** CSS object-position that keeps the subject in a circular crop */focus:string;artist:string;license:string;source:string};

const photo=(key:string)=>`/assets/landmarks/${key}.jpg`;

export const landmarks:Record<string,Landmark>={
 'India':{name:'Ram Mandir, Ayodhya',image:photo('india'),focus:'50% 45%',artist:'Prime Minister’s Office, Government of India',license:'GODL-India',source:'https://commons.wikimedia.org/wiki/File:Shri_Ram_Janambhoomi_Mandir,_Ayodhya_Dham.jpg'},
 'United States':{name:'Statue of Liberty',image:photo('usa'),focus:'50% 18%',artist:'Daniel Schwen',license:'Public domain',source:'https://commons.wikimedia.org/wiki/File:Statue_of_Liberty_frontal_2_crop.JPG'},
 'United Kingdom':{name:'Elizabeth Tower (Big Ben)',image:photo('uk'),focus:'50% 45%',artist:'Ввласенко',license:'CC BY-SA 4.0',source:'https://commons.wikimedia.org/wiki/File:Big_Ben_in_the_June_evening.jpg'},
 'UAE':{name:'Burj Khalifa',image:photo('uae'),focus:'52% 35%',artist:'Laika ac',license:'CC BY-SA 2.0',source:'https://commons.wikimedia.org/wiki/File:Burj_Khalifa_(16260269606).jpg'},
 'Germany':{name:'Brandenburg Gate',image:photo('germany'),focus:'50% 50%',artist:'Dietmar Rabich',license:'CC BY-SA 4.0',source:'https://commons.wikimedia.org/wiki/File:Berlin,_Brandenburger_Tor_--_2008_--_0153.jpg'},
 'Israel':{name:'Bahá’í Gardens, Haifa',image:photo('israel'),focus:'50% 18%',artist:'deror_avi',license:'CC BY-SA 3.0',source:'https://commons.wikimedia.org/wiki/File:Bahai_Gardens_P1020963.JPG'},
};

/** Shown on the home card. The photo is of nearby Dallas, not of Frisco itself. */
export const homeSkyline:Landmark={name:'Dallas skyline',image:photo('frisco'),focus:'60% 40%',artist:'IcedCowboyCoffee',license:'CC0',source:'https://commons.wikimedia.org/wiki/File:Dallas_-_The_West_End_and_Uptown_neighborhoods_May_2024.jpg'};
