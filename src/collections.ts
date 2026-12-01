/**
 * Hand-picked episode lists, opened from the "What you'll learn" cards on the home page
 * (/conversations?collection=<key>). Items are listed in display order, by YouTube video id.
 */
export type Collection={label:string;intro:string;items:{id:string;guest:string;title?:string}[]};

export const collections:Record<string,Collection>={
 entrepreneurship:{
  label:'Entrepreneurship & Business',
  intro:'These conversations focus on building companies, startup journeys and entrepreneurship.',
  items:[
   {id:'Z8xub7Oc-sk',guest:'Yahya Cheema'},
   {id:'TdJossQ4UXU',guest:'Vishrut Srivastava'},
   {id:'joPm-w5VBGg',guest:'Pavi Gupta'},
   // The site's guest list names Nagendra Singh for this episode; the supplied list said "not confirmed".
   {id:'QYO-UjvSuNM',guest:'Nagendra Singh'},
   {id:'LYeJu_sA1JM',guest:'Ananthanarayanan S'},
   {id:'xIHCJr3nVRo',guest:'Indrajit Kar & Zonunfeli Ralte'},
  ],
 },
 leadership:{
  label:'Leadership & Decision Making',
  intro:'These episodes focus on executive experience, leadership philosophy, decisions and professional responsibility.',
  items:[
   // Commander Ram has one full episode on the channel: "Life Inside a Submarine".
   {id:'8UWedEcdUAk',guest:'Commander Ram'},
   {id:'R_eRsCIGCik',guest:'Ankita Deswal'},
   {id:'-UslVSo-BiI',guest:'Nikhil Bimbrahw'},
   {id:'UWD2CUte-qo',guest:'Nikhil Bimbrahw'},
   {id:'FtHy58fmi8E',guest:'Tapan Kumar Datta',title:"Why Every Leader Is Using AI Now (Before It's Too Late)"},
  ],
 },
 investing:{
  label:'Investing & Business Growth',
  intro:'These conversations focus on what investors look for, how companies get funded and what helps them grow.',
  items:[
   {id:'OmSfxSfBE6I',guest:'Pranav Pai'},
   {id:'jZqR3_Vj4Fk',guest:'Beny Rubinstein'},
   {id:'S8bp9Axa0EI',guest:'Stefano Ferrara'},
   {id:'m19dviOKDbk',guest:'Sunil Grover'},
   {id:'fYXAbtHbYuk',guest:'David Brown'},
   {id:'7WzSpSLDAlk',guest:'Neeraj Bansal'},
  ],
 },
 technology:{
  label:'Technology & Innovation',
  intro:'These conversations focus on AI, engineering and emerging technology, explained by the people building them.',
  items:[
   {id:'B2roTlSVjhI',guest:'Kevin Surace'},
   {id:'tDbW1XodB-o',guest:'Vijay Srinivas Agneeswaran'},
   {id:'qs4YkGZKAuM',guest:'Abhishek Gupta',title:'The Biggest AI Trends of 2026: Claude AI, AI Agents & Physical AI'},
   {id:'DKNVC6QcjfQ',guest:'Ankit Gupta'},
   // The supplied list swapped these two guests; names below follow each episode's own guest.
   {id:'hJJpezzr4oQ',guest:'Bhabesh Panigrahi'},
   {id:'SCLlaj20i8U',guest:'Andrew Steiger'},
   {id:'B6pIxIZm_2A',guest:'Balaji Raghunanthan'},
  ],
 },
 career:{
  label:'Career & Personal Growth',
  intro:'These conversations focus on skills, careers and growing through every stage of work.',
  items:[
   // The site's guest list titles this video "AI Skills Every Student Needs in 2026"; its YouTube title is the one shown here.
   {id:'jZqR3_Vj4Fk',guest:'Beny Rubinstein'},
   {id:'Wtr2BVEFfrI',guest:'Shlok Gupta'},
   {id:'JYNslC2ND8g',guest:'Vineet Kumar'},
   {id:'D84DbQVZjtY',guest:'Tiankai Feng'},
   {id:'YWlKyKwOavo',guest:'Viswanath S.R.'},
   {id:'z8KwdaK108k',guest:'Lakshman Jamili'},
   {id:'rp87zhFJZgU',guest:'Rahul Aggarwal'},
   {id:'9eJ9QOzVCzQ',guest:'Manish Kumar'},
  ],
 },
 industry:{
  label:'Industry Insights & Future Trends',
  intro:'These conversations focus on where industries are heading and what the next few years could look like.',
  items:[
   {id:'6ZsgA6UvOFk',guest:'Prof. Dr. Kathrin Kind'},
   {id:'imGYBKye9Mw',guest:'John Straw'},
   {id:'c670l6y7ksA',guest:'Naresh Choudhary'},
   {id:'qCRBzhVTlyw',guest:'Sriram Arumelli'},
   // The site's guest list names Aryan Mohindra for this episode; the supplied list said "not confirmed".
   {id:'g1NmvYdybho',guest:'Aryan Mohindra'},
  ],
 },
};
