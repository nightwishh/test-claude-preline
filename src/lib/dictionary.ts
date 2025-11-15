type Dictionary = Record<string, string>;

const dictionary: Dictionary = {
  // Hero Section - Shared across all hero components
  'hero.headline': 'Start your journey with {{brand}}',
  'hero.subheadline': 'Build Better Products',
  'hero.alternateHeadline': 'Bringing Art to everything',
  'hero.primaryHeadline': 'Build Better Products',
  'hero.brandName': 'Preline',
  'hero.subtext': 'Hand-picked professionals and expertly crafted components, designed for any kind of entrepreneur.',
  'hero.description': 'Preline UI is an open-source set of prebuilt UI components, ready-to-use examples and Figma design system based on the utility-first Tailwind CSS framework.',
  'hero.highlightWord': 'Together',
  'hero.highlightWord2': 'simple',
  
  // Hero Buttons
  'hero.getStartedButton': 'Get started',
  'hero.contactSalesButton': 'Contact sales team',
  'hero.requestDemoButton': 'Request demo',
  'hero.playButton': 'Play the overview',
  'hero.readCaseStudiesButton': 'Read Case Studies',
  
  // Hero Form Elements
  'hero.emailPlaceholder': 'Enter work email',
  
  // Hero Announcements & Labels
  'hero.announcement': 'PRO release - Join to waitlist',
  'hero.trustedBy': 'Trusted by:',
  'hero.packageManager': 'Package Manager:',
  'hero.packageType': 'npm',
  'hero.installCommand': '$ npm i preline',
  'hero.installationGuide': 'Installation Guide',
  
  // Hero Ratings & Reviews
  'hero.rating1': '4.6',
  'hero.reviews1': '12k reviews',
  'hero.rating2': '4.8',
  'hero.reviews2': '5k reviews',
  
  // Hero Carousel Content
  'hero.slide1Brand': 'Nike React',
  'hero.slide1Headline': 'Rewriting sport\'s playbook for billions of athletes',
  'hero.slide2Brand': 'CoolApps',
  'hero.slide2Headline': 'From mobile apps to gaming consoles',
  'hero.slide3Brand': 'Grumpy',
  'hero.slide3Headline': 'Bringing Art to everything',
  
  // Hero Navigation
  'hero.previousButton': 'Previous',
  'hero.nextButton': 'Next',

  // Pricing Section
  'pricing.title': 'Solo, agency or team? We\'ve got you covered.',
  'pricing.professionalTitle': 'Professional',
  'pricing.professionalDescription': 'Everything a small team needs.',
  'pricing.professionalPrice': '$18',
  'pricing.professionalPriceDecimal': '.00',
  'pricing.professionalPricePeriod': 'USD / monthly',
  'pricing.feature1': 'Up to 10 people',
  'pricing.feature2': 'Collect data',
  'pricing.feature3': 'Code extensibility',
  'pricing.feature4': 'Custom permissions',
  'pricing.feature5': 'Custom infrastructure',
  'pricing.feature6': 'Custom Design',
  'pricing.feature7': 'Unlimited Projects',
  'pricing.feature8': 'Advanced integrations',
  'pricing.feature9': 'Dedicated Account Manager',
  'pricing.professionalCta': 'Start free trial',
  'pricing.teamTitle': 'Team',
  'pricing.teamDescription': 'Growing teams and agency.',
  'pricing.teamPrice': '$38',
  'pricing.teamPriceDecimal': '.00',
  'pricing.teamPricePeriod': 'USD / monthly',
  'pricing.teamsTitle': 'Team',
  'pricing.teamsDescription': 'Growing teams and agency.',
  'pricing.mostPopular': 'Most popular',
  'pricing.cancelAnytime': 'Cancel anytime',
  'pricing.noCardRequired': 'No card required.',
  'pricing.startFreeTrial': 'Start free trial',

  // Pricing01 specific keys (different pricing template)
  'pricing01.title': 'Pricing',
  'pricing01.description': 'Whatever your status, our offers evolve according to your needs.',
  'pricing01.monthlyLabel': 'Monthly',
  'pricing01.annuallyLabel': 'Annually',
  'pricing01.saveDiscount': 'Save up to 10%',
  'pricing01.freePlanTitle': 'Free',
  'pricing01.freePlanPrice': 'Free',
  'pricing01.freePlanDescription': 'Forever free',
  'pricing01.freePlanFeature1': '1 user',
  'pricing01.freePlanFeature2': 'Plan features',
  'pricing01.freePlanFeature3': 'Product support',
  'pricing01.freePlanCta': 'Sign up',
  'pricing01.startupBadge': 'Most popular',
  'pricing01.startupTitle': 'Startup',
  'pricing01.startupPrice': '39',
  'pricing01.startupDescription': 'All the basics for starting a new business',
  'pricing01.startupFeature1': '2 users',
  'pricing01.startupFeature2': 'Plan features',
  'pricing01.startupFeature3': 'Product support',
  'pricing01.startupCta': 'Sign up',
  'pricing01.teamTitle': 'Team',
  'pricing01.teamPrice': '89',
  'pricing01.teamDescription': 'Everything you need for a growing business',
  'pricing01.teamFeature1': '5 users',
  'pricing01.teamFeature2': 'Plan features',
  'pricing01.teamFeature3': 'Product support',
  'pricing01.teamCta': 'Sign up',

  // Testimonials Section
  'testimonials.title': 'It\'s all about speed',
  'testimonials.subtitle': 'We provide you with a test account that can be set up in seconds. Our main focus is getting responses to you as soon as we can.',
  'testimonials.quote': 'Amazing people to work with. Very fast and professional partner.',
  'testimonials.authorName': 'Josh Grazioso',
  'testimonials.authorTitle': 'Director Payments & Risk | Airbnb',
  'testimonials.stat1': '45k+',
  'testimonials.stat1Description': 'users - from new startups to public companies',
  'testimonials.stat2': '23%',
  'testimonials.stat2Description': 'increase in traffic on webpages with Looms',
  'testimonials.stat3': '9.3%',
  'testimonials.stat3Description': 'boost in reply rates across sales outreach',
  'testimonials.stat4': '2x',
  'testimonials.stat4Description': 'faster than previous Preline versions',

  // Testimonials Reviews
  'testimonials.review1': 'Truly great template and costumer support.',
  'testimonials.review2': 'The best one I\'ve ever come across.',
  'testimonials.review3': 'This is a truly beautiful template.',
  'testimonials.review4': 'Great design and thorough documentation.',

  // Testimonials Cards
  'testimonials.card1Quote': 'I\'m absolutely floored by the level of care and attention to detail the team at HS have put into this theme and for one can guarantee that I will be a return customer.',
  'testimonials.card1Author': 'Nicole Grazioso',
  'testimonials.card1AuthorTitle': 'Director Payments & Risk | HubSpot',
  'testimonials.card2Quote': 'With Preline, we\'re able to easily track our performance in full detail. It\'s become an essential tool for us to grow and engage with our audience.',
  'testimonials.card2Author': 'Josh Tyson',
  'testimonials.card2AuthorTitle': 'Product Manager | Capsule',
  'testimonials.card3Quote': 'In September, I will be using this theme for 2 years. I went through multiple updates and changes and I\'m very glad to see the consistency and effort made by the team.',
  'testimonials.card3Author': 'Luisa',
  'testimonials.card3AuthorTitle': 'Senior Director of Operations | Fitbit',

  // Clients Section
  'clients.title': 'Trusted by Open Source, enterprise, and more than 99,000 of you',
  
  // Common
  'common.heroImageAlt': 'Hero Image',

  // FAQ
  'faq.title': 'Frequently Asked Questions',

  // Footer
  'footer.brand': '...',
  'footer.legal': '...',
};

export default dictionary;

export function t(key: string): string {
  return dictionary[key] || key;
}