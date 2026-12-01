/**
 * LinkedIn profiles as supplied by the site owner, keyed by the guest name the cards show.
 * The icon appears only for a guest listed here; no URL is guessed. David Smith Maanthi has no URL.
 * A guest in `xProfiles` shows their X profile instead of a LinkedIn one.
 */
const profiles:Record<string,string>={
 'Amit Patel':'amitashwinpatel',
 'Pranav Pai':'pranavpai',
 'Navisha Prabhakar':'navisha-prabhakar-81ba485a',
 'Sunil Grover':'sunilgrover',
 'Kevin Surace':'ksurace',
 'John Straw':'johnstraw',
 'Prof. Dr. Kathrin Kind':'drkind',
 'Stefano Ferrara':'stefanoferrara',
 'Dr. Manish Gupta':'manish-gupta-phd-aiexpert',
 'David Brown':'davidbrown07',
 'Yahya Cheema':'ycheema',
 'Andrew Steiger':'andrewsteiger',
 'Angshuman Kanjilal':'angshuman-technology-executive',
 'Veena V':'veenavis',
 'Naresh Choudhary':'nareshchoudhary',
 'Commander Ram':'commanderram',
 'Sqn Ldr (Retd.) Ankita Deswal':'ankita-deswal',
 'Vijay Srinivas Agneeswaran':'avijaysrinivas',
 'Abhishek Gupta':'abhishekgupta86',
 'Ananthanarayanan S':'ananth',
 'Tapan Kumar Datta':'tapan-kumar-dutta-6239046',
 'Rajan Gupta':'rajan-gupta-cap',
 'Sriram Arumelli':'sriramarumelli',
 'Shlok Gupta':'guptashlok',
 'Tiankai Feng':'tiankaifeng',
 'Vineet Kumar':'vinit-kumar-49417617',
 'Beny Rubinstein':'rubinsteinbeny',
 'Viswanath S.R.':'viswanath-sr-vish-47840116',
 'Zahir Akhtar Ahmed':'zahirakhtarahmed',
 'Vishrut Srivastava':'vishrut',
 'Pavi Gupta':'pavigupta',
 'Indrajit Kar':'indrajit-kar',
 'Zonunfeli Ralte':'zonunfeli',
 'Bhabesh Panigrahi':'bhabesh-panigrahi-m-s-mba-a7341b6',
 'Vikram Shanbhag':'vikramshanbhag',
 'Lakshman Jamili':'lakshman-jamili-584bb6111',
 'Rahul Aggarwal':'rahulaaggarwal',
 'Nagendra Singh':'nagendra-singh-a596b049',
 'Nikhil Bimbrahw':'nikhilbimbrahw',
 'Ankit Gupta':'ankit-gupta-a04a2b1b',
 'Balaji Raghunanthan':'balaji-raghunathan-0060753',
 'Manish Kumar':'manish-kumarsinha',
 'Neeraj Bansal':'versity',
 // Divya Unnikrishnan and David Ross were supplied with the same address; kept as given.
 'Aqeel Syed Shamsi':'aqeel-syed-shamsi',
 'Aryan Mohindra':'aryan-mohindra-a0540a212',
 'Chandrani Mukherjee':'chandrani-mukherjee-usa-nj',
 'Divya Unnikrishnan':'ukdivya',
 'David Ross':'ukdivya',
 'Gaurav Mathur':'gaurav-mathur-59857758',
 'Hash Basheer':'hashbasheer',
 'Marvin Martinez':'marvin-bandsawai',
 'Rewin Koul':'rewin-koul-5368a959',
 'Vladimir Greavu':'vladimir-greavu-351737a',
 'Walid Abou Ali':'walid-abou-ali-45680a43',
};

export const guestLinkedIn:Record<string,string>=Object.fromEntries(Object.entries(profiles).map(([name,slug])=>[name,`https://www.linkedin.com/in/${slug}/`]));

const xProfiles:Record<string,string>={'Dr. Aniruddha Malpani':'https://x.com/malpani?lang=en'};

export type SocialLink={name:string;url:string;network:'LinkedIn'|'X'};

/** The links for a card; a shared card ("A & B") gets one for each person who has a URL. */
export const socialLinksFor=(cardName:string)=>cardName.split(' & ').flatMap((name):SocialLink[]=>{
 if(xProfiles[name])return[{name,url:xProfiles[name],network:'X'}];
 return guestLinkedIn[name]?[{name,url:guestLinkedIn[name],network:'LinkedIn'}]:[];
});
