import type { Language } from '../types/agri';

export const TRANSLATIONS: Record<
  Language,
  {
    brand: string;
    navMarketplace: string;
    navHowItWorks: string;
    navBenefits: string;
    navMarketIntel: string;
    getStarted: string;
    farmerLogin: string;
    buyerLogin: string;
    adminLogin: string;
    heroTag: string;
    heroTitle: string;
    heroSubtitle: string;
    proofItems: { value: string; label: string }[];
    featuresTitle: string;
    featuresSubtitle: string;
    features: { index: string; title: string; desc: string }[];
    howItWorksTitle: string;
    howItWorksSteps: { step: string; title: string; desc: string }[];
    benefitsTitle: string;
    farmerBenefitsTitle: string;
    farmerBenefits: string[];
    buyerBenefitsTitle: string;
    buyerBenefits: string[];
    footerNotice: string;
    sidebar: {
      dashboard: string;
      marketplace: string;
      myListings: string;
      transactions: string;
      marketIntel: string;
      rewards: string;
      wallet: string;
      equipment: string;
      assistant: string;
      admin: string;
      signOut: string;
      switchRoleDemo: string;
    };
    dashboard: {
      welcome: string;
      farmerSubtitle: string;
      buyerSubtitle: string;
      totalListings: string;
      activeBids: string;
      completedSales: string;
      rewardPoints: string;
      availableCrops: string;
      acceptedBids: string;
      purchaseCount: string;
      demoWalletBalance: string;
      quickListCrop: string;
      quickBrowseMarket: string;
      recentTransactions: string;
      pendingBidsTitle: string;
      demoFlowTitle: string;
      demoFlowDesc: string;
    };
    marketplace: {
      title: string;
      subtitle: string;
      searchPlaceholder: string;
      allCategories: string;
      locationFilter: string;
      maxPriceFilter: string;
      expectedPrice: string;
      highestBid: string;
      noBidsYet: string;
      viewAndBid: string;
      bidsCount: string;
      sampleTag: string;
    };
    common: {
      save: string;
      cancel: string;
      confirm: string;
      accept: string;
      reject: string;
      submitBid: string;
      loading: string;
      noData: string;
      english: string;
      kannada: string;
    };
  }
> = {
  en: {
    brand: 'AgriConnect AI',
    navMarketplace: 'Marketplace',
    navHowItWorks: 'How It Works',
    navBenefits: 'Benefits',
    navMarketIntel: 'Market Insights',
    getStarted: 'Get Started',
    farmerLogin: 'Farmer Login',
    buyerLogin: 'Buyer Login',
    adminLogin: 'Admin Portal',
    heroTag: 'Direct Farm-to-Market Trading',
    heroTitle: 'Sell your harvest directly to verified buyers through open bidding.',
    heroSubtitle:
      'AgriConnect AI removes layers of intermediaries so farmers keep more value from every quintal, buyers source traceable produce transparently, and Gemini AI supports every decision in English and Kannada.',
    proofItems: [
      { value: '0%', label: 'Middleman brokerage on direct bids' },
      { value: '100%', label: 'Transparent recorded trade agreements' },
      { value: 'EN / ಕನ್ನಡ', label: 'Bilingual farmer-first workspace' },
      { value: '24/7', label: 'AI guidance for listings & storage' },
    ],
    featuresTitle: 'Built for direct agricultural trade',
    featuresSubtitle:
      'Every step from listing your harvest to accepting a confirmed bid lives in one clear, verifiable workspace.',
    features: [
      {
        index: '01.',
        title: 'Direct Crop Marketplace',
        desc: 'Publish harvest quantity, expected price, moisture notes, and farm photos directly to regional buyers.',
      },
      {
        index: '02.',
        title: 'Competitive Buyer Bidding',
        desc: 'Buyers submit transparent bids per unit. Farmers review every offer and confirm acceptance before a trade locks.',
      },
      {
        index: '03.',
        title: 'AI Agricultural Assistant',
        desc: 'Ask Gemini-powered guidance on grading crops, understanding bids, and post-harvest storage in English or Kannada.',
      },
      {
        index: '04.',
        title: 'Market Intelligence & Rewards',
        desc: 'Compare clearly labelled sample reference benchmarks and earn demonstration reward points for verified listings and trades.',
      },
    ],
    howItWorksTitle: 'How direct trading works',
    howItWorksSteps: [
      {
        step: 'Step 01',
        title: 'Register your farm or buyer account',
        desc: 'Sign in securely with Google and complete your Farmer or Buyer profile with district and language preference.',
      },
      {
        step: 'Step 02',
        title: 'List harvest or browse crops',
        desc: 'Farmers post crops with expected INR prices; buyers filter by crop type, district, and budget.',
      },
      {
        step: 'Step 03',
        title: 'Compare competitive bids',
        desc: 'Buyers place timestamped bids. Farmers receive instant notifications and review every offer.',
      },
      {
        step: 'Step 04',
        title: 'Confirm trade & earn rewards',
        desc: 'Farmer confirmation records a verified transaction for both parties and awards farmer demo reward points.',
      },
    ],
    benefitsTitle: 'Clear value for both sides of the harvest',
    farmerBenefitsTitle: 'For Farmers',
    farmerBenefits: [
      'Set your own expected price and let multiple buyers compete openly.',
      'No hidden middleman deductions or surprise mandi commissions.',
      'Confirmation modal protects every bid acceptance before locking a sale.',
      'Earn demo reward points for verified listings and completed trades.',
    ],
    buyerBenefitsTitle: 'For Buyers & Businesses',
    buyerBenefits: [
      'Source graded produce directly from village and district farms.',
      'Track active bids, accepted trades, and order progress in real time.',
      'Test purchasing flows safely using the demonstration prepaid wallet.',
      'Access agricultural equipment listings and sample price benchmarks.',
    ],
    footerNotice:
      'AgriConnect AI Hackathon Prototype. Market intelligence charts, rewards, and buyer wallet use clearly labelled sample/demonstration data.',
    sidebar: {
      dashboard: 'Dashboard',
      marketplace: 'Crop Marketplace',
      myListings: 'My Crop Listings',
      transactions: 'Transactions',
      marketIntel: 'Market Intelligence',
      rewards: 'Farmer Rewards',
      wallet: 'Buyer Demo Wallet',
      equipment: 'Agri Equipment',
      assistant: 'AI Assistant',
      admin: 'Admin Console',
      signOut: 'Sign Out',
      switchRoleDemo: 'Demo Role View',
    },
    dashboard: {
      welcome: 'Welcome back',
      farmerSubtitle: 'Manage your crop listings, review incoming buyer bids, and track farm trades.',
      buyerSubtitle: 'Discover farm-direct crops, manage active bids, and track your demonstration wallet.',
      totalListings: 'Total Crop Listings',
      activeBids: 'Active Bids',
      completedSales: 'Completed Sales',
      rewardPoints: 'Reward Points',
      availableCrops: 'Available Crops',
      acceptedBids: 'Accepted Bids',
      purchaseCount: 'Recorded Purchases',
      demoWalletBalance: 'Demo Wallet Balance',
      quickListCrop: 'List a New Crop',
      quickBrowseMarket: 'Browse Marketplace',
      recentTransactions: 'Recent Transactions',
      pendingBidsTitle: 'Bids Awaiting Your Review',
      demoFlowTitle: 'End-to-End 8-Step Demo Flow',
      demoFlowDesc: 'Follow these live steps to experience the complete Farmer-to-Buyer trading lifecycle.',
    },
    marketplace: {
      title: 'Crop Marketplace',
      subtitle: 'Search direct farm harvests, inspect quality details, and submit competitive bids.',
      searchPlaceholder: 'Search crops, villages, or farmers...',
      allCategories: 'All Categories',
      locationFilter: 'Filter by district or state...',
      maxPriceFilter: 'Max price (₹)',
      expectedPrice: 'Expected Price',
      highestBid: 'Highest Bid',
      noBidsYet: 'No bids yet',
      viewAndBid: 'Inspect & Bid',
      bidsCount: 'bids',
      sampleTag: 'Sample Listing',
    },
    common: {
      save: 'Save',
      cancel: 'Cancel',
      confirm: 'Confirm',
      accept: 'Accept Bid',
      reject: 'Reject',
      submitBid: 'Submit Bid',
      loading: 'Loading...',
      noData: 'No records found yet.',
      english: 'English',
      kannada: 'ಕನ್ನಡ',
    },
  },
  kn: {
    brand: 'AgriConnect AI',
    navMarketplace: 'ಮಾರುಕಟ್ಟೆ',
    navHowItWorks: 'ಕಾರ್ಯವಿಧಾನ',
    navBenefits: 'ಪ್ರಯೋಜನಗಳು',
    navMarketIntel: 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ',
    getStarted: 'ಪ್ರಾರಂಭಿಸಿ',
    farmerLogin: 'ರೈತ ಲಾಗಿನ್',
    buyerLogin: 'ಖರೀದಿದಾರ ಲಾಗಿನ್',
    adminLogin: 'ನಿರ್ವಾಹಕ ಪೋರ್ಟಲ್',
    heroTag: 'ನೇರ ರೈತ-ಮಾರುಕಟ್ಟೆ ವ್ಯಾಪಾರ',
    heroTitle: 'ಪಾರದರ್ಶಕ ಬಿಡ್ಡಿಂಗ್ ಮೂಲಕ ನಿಮ್ಮ ಬೆಳೆಯನ್ನು ನೇರವಾಗಿ ಖರೀದಿದಾರರಿಗೆ ಮಾರಾಟ ಮಾಡಿ.',
    heroSubtitle:
      'ಮಧ್ಯವರ್ತಿಗಳ ಅವಲಂಬನೆಯನ್ನು ಕಡಿಮೆ ಮಾಡಿ ರೈತರಿಗೆ ಉತ್ತಮ ಬೆಲೆ, ಖರೀದಿದಾರರಿಗೆ ನೇರ ಗುಣಮಟ್ಟದ ಬೆಳೆ ಮತ್ತು ಕನ್ನಡ ಹಾಗೂ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ AI ಕೃಷಿ ಸಹಾಯವನ್ನು ಒದಗಿಸುವ ವೇದಿಕೆ.',
    proofItems: [
      { value: '0%', label: 'ನೇರ ಬಿಡ್‌ಗಳಲ್ಲಿ ಮಧ್ಯವರ್ತಿ ಶುಲ್ಕವಿಲ್ಲ' },
      { value: '100%', label: 'ಪಾರದರ್ಶಕ ದಾಖಲಿತ ವ್ಯಾಪಾರ ಒಪ್ಪಂದಗಳು' },
      { value: 'EN / ಕನ್ನಡ', label: 'ದ್ವಿಭಾಷಾ ರೈತ-ಸ್ನೇಹಿ ವೇದಿಕೆ' },
      { value: '24/7', label: 'ಬೆಳೆ ಮತ್ತು ಮಾರುಕಟ್ಟೆ AI ಮಾರ್ಗದರ್ಶನ' },
    ],
    featuresTitle: 'ನೇರ ಕೃಷಿ ವ್ಯಾಪಾರಕ್ಕಾಗಿ ನಿರ್ಮಿಸಲಾಗಿದೆ',
    featuresSubtitle:
      'ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡುವುದರಿಂದ ಹಿಡಿದು ಬಿಡ್ ಸ್ವೀಕರಿಸಿ ವಹಿವಾಟು ಪೂರ್ಣಗೊಳಿಸುವವರೆಗೆ ಎಲ್ಲವೂ ಒಂದೇ ಸ್ಥಳದಲ್ಲಿ.',
    features: [
      {
        index: '01.',
        title: 'ನೇರ ಬೆಳೆ ಮಾರುಕಟ್ಟೆ',
        desc: 'ಬೆಳೆಯ ಪ್ರಮಾಣ, ನಿರೀಕ್ಷಿತ ಬೆಲೆ, ಗುಣಮಟ್ಟದ ವಿವರ ಮತ್ತು ಫೋಟೋಗಳನ್ನು ನೇರವಾಗಿ ಖರೀದಿದಾರರಿಗೆ ಪ್ರಕಟಿಸಿ.',
      },
      {
        index: '02.',
        title: 'ಸ್ಪರ್ಧಾತ್ಮಕ ಬಿಡ್ಡಿಂಗ್',
        desc: 'ಖರೀದಿದಾರರು ಪ್ರತಿ ಘಟಕಕ್ಕೆ ಬಿಡ್ ಸಲ್ಲಿಸುತ್ತಾರೆ. ರೈತರು ಪರಿಶೀಲಿಸಿ ದೃಢೀಕರಿಸಿದ ನಂತರವೇ ಮಾರಾಟವಾಗುತ್ತದೆ.',
      },
      {
        index: '03.',
        title: 'AI ಕೃಷಿ ಸಹಾಯಕ',
        desc: 'ಕನ್ನಡ ಅಥವಾ ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಬೆಳೆ ಪಟ್ಟಿ, ಬಿಡ್ ಪ್ರಕ್ರಿಯೆ ಮತ್ತು ಕೃಷಿ ಪ್ರಶ್ನೆಗಳಿಗೆ ಜೆಮಿನಿ AI ಸಹಾಯ ಪಡೆಯಿರಿ.',
      },
      {
        index: '04.',
        title: 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ ಮತ್ತು ಬಹುಮಾನ',
        desc: 'ಮಾದರಿ ಬೆಲೆ ಹೋಲಿಕೆ ಚಾರ್ಟ್‌ಗಳನ್ನು ನೋಡಿ ಮತ್ತು ದೃಢೀಕೃತ ಚಟುವಟಿಕೆಗಳಿಂದ ಡೆಮೊ ಬಹುಮಾನ ಅಂಕಗಳನ್ನು ಗಳಿಸಿ.',
      },
    ],
    howItWorksTitle: 'ನೇರ ವ್ಯಾಪಾರ ಹೇಗೆ ನಡೆಯುತ್ತದೆ',
    howItWorksSteps: [
      {
        step: 'ಹಂತ 01',
        title: 'ರೈತ ಅಥವಾ ಖರೀದಿದಾರರಾಗಿ ನೋಂದಾಯಿಸಿ',
        desc: 'ಗೂಗಲ್ ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿ ಲಾಗಿನ್ ಆಗಿ ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ಭಾಷೆಯ ವಿವರಗಳನ್ನು ಸೇರಿಸಿ.',
      },
      {
        step: 'ಹಂತ 02',
        title: 'ಬೆಳೆ ಪಟ್ಟಿ ಮಾಡಿ ಅಥವಾ ಹುಡುಕಿ',
        desc: 'ರೈತರು ನಿರೀಕ್ಷಿತ ಬೆಲೆಯೊಂದಿಗೆ ಬೆಳೆ ಸೇರಿಸುತ್ತಾರೆ; ಖರೀದಿದಾರರು ಜಿಲ್ಲೆ ಮತ್ತು ಬೆಲೆಯ ಆಧಾರದ ಮೇಲೆ ಹುಡುಕುತ್ತಾರೆ.',
      },
      {
        step: 'ಹಂತ 03',
        title: 'ಬಿಡ್‌ಗಳನ್ನು ಹೋಲಿಕೆ ಮಾಡಿ',
        desc: 'ಖರೀದಿದಾರರು ಬಿಡ್ ಸಲ್ಲಿಸುತ್ತಾರೆ. ರೈತರು ಎಲ್ಲಾ ಬಿಡ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಉತ್ತಮ ಬೆಲೆಯನ್ನು ಆಯ್ಕೆ ಮಾಡುತ್ತಾರೆ.',
      },
      {
        step: 'ಹಂತ 04',
        title: 'ವಹಿವಾಟು ದೃಢೀಕರಿಸಿ ಮತ್ತು ಅಂಕ ಗಳಿಸಿ',
        desc: 'ರೈತರ ದೃಢೀಕರಣದ ನಂತರ ವಹಿವಾಟು ದಾಖಲಾಗುತ್ತದೆ ಮತ್ತು ರೈತರಿಗೆ ಡೆಮೊ ಬಹುಮಾನ ಅಂಕಗಳು ದೊರೆಯುತ್ತವೆ.',
      },
    ],
    benefitsTitle: 'ರೈತರು ಮತ್ತು ಖರೀದಿದಾರರಿಬ್ಬರಿಗೂ ಸ್ಪಷ್ಟ ಲಾಭ',
    farmerBenefitsTitle: 'ರೈತರಿಗೆ',
    farmerBenefits: [
      'ನಿಮ್ಮ ಬೆಳೆಗೆ ನೀವೇ ನಿರೀಕ್ಷಿತ ಬೆಲೆಯನ್ನು ನಿಗದಿಪಡಿಸಿ.',
      'ಮಧ್ಯವರ್ತಿಗಳ ಕಮಿಷನ್ ಇಲ್ಲದೆ ನೇರವಾಗಿ ಮಾರಾಟ ಮಾಡಿ.',
      'ಬಿಡ್ ಸ್ವೀಕರಿಸುವ ಮೊದಲು ದೃಢೀಕರಣ ರಕ್ಷಣೆ.',
      'ಪ್ರತಿ ಪಟ್ಟಿ ಮತ್ತು ಮಾರಾಟಕ್ಕೆ ಡೆಮೊ ಬಹುಮಾನ ಅಂಕಗಳು.',
    ],
    buyerBenefitsTitle: 'ಖರೀದಿದಾರರು ಮತ್ತು ವ್ಯಾಪಾರಿಗಳಿಗೆ',
    buyerBenefits: [
      'ಗ್ರಾಮ ಮತ್ತು ಜಿಲ್ಲಾ ಮಟ್ಟದ ರೈತರಿಂದ ನೇರವಾಗಿ ಬೆಳೆ ಖರೀದಿಸಿ.',
      'ಸಕ್ರಿಯ ಬಿಡ್‌ಗಳು ಮತ್ತು ವಹಿವಾಟು ಸ್ಥಿತಿಯನ್ನು ನೇರವಾಗಿ ಗಮನಿಸಿ.',
      'ಡೆಮೊ ಪ್ರಿಪೇಯ್ಡ್ ವ್ಯಾಲೆಟ್ ಮೂಲಕ ಸುರಕ್ಷಿತವಾಗಿ ಪರೀಕ್ಷಿಸಿ.',
      'ಕೃಷಿ ಉಪಕರಣಗಳು ಮತ್ತು ಮಾದರಿ ಬೆಲೆ ವಿಶ್ಲೇಷಣೆಯನ್ನು ಪಡೆಯಿರಿ.',
    ],
    footerNotice:
      'AgriConnect AI ಹ್ಯಾಕಥಾನ್ ಮಾದರಿ. ಮಾರುಕಟ್ಟೆ ದತ್ತಾಂಶ, ಬಹುಮಾನಗಳು ಮತ್ತು ವ್ಯಾಲೆಟ್ ಸ್ಪಷ್ಟವಾಗಿ ಗುರುತಿಸಲಾದ ಮಾದರಿ/ಡೆಮೊ ದತ್ತಾಂಶವನ್ನು ಬಳಸುತ್ತವೆ.',
    sidebar: {
      dashboard: 'ಡ್ಯಾಶ್‌ಬೋರ್ಡ್',
      marketplace: 'ಬೆಳೆ ಮಾರುಕಟ್ಟೆ',
      myListings: 'ನನ್ನ ಬೆಳೆ ಪಟ್ಟಿಗಳು',
      transactions: 'ವಹಿವಾಟುಗಳು',
      marketIntel: 'ಮಾರುಕಟ್ಟೆ ಮಾಹಿತಿ',
      rewards: 'ರೈತ ಬಹುಮಾನಗಳು',
      wallet: 'ಖರೀದಿದಾರ ಡೆಮೊ ವ್ಯಾಲೆಟ್',
      equipment: 'ಕೃಷಿ ಉಪಕರಣಗಳು',
      assistant: 'AI ಕೃಷಿ ಸಹಾಯಕ',
      admin: 'ನಿರ್ವಾಹಕ ಕನ್ಸೋಲ್',
      signOut: 'ಲಾಗ್ ಔಟ್',
      switchRoleDemo: 'ಡೆಮೊ ಪಾತ್ರ ಬದಲಿಸಿ',
    },
    dashboard: {
      welcome: 'ಸ್ವಾಗತ',
      farmerSubtitle: 'ನಿಮ್ಮ ಬೆಳೆ ಪಟ್ಟಿಗಳನ್ನು ನಿರ್ವಹಿಸಿ, ಬಿಡ್‌ಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ವಹಿವಾಟುಗಳನ್ನು ಗಮನಿಸಿ.',
      buyerSubtitle: 'ನೇರ ರೈತ ಬೆಳೆಗಳನ್ನು ಅನ್ವೇಷಿಸಿ, ಬಿಡ್‌ಗಳನ್ನು ನಿರ್ವಹಿಸಿ ಮತ್ತು ಡೆಮೊ ವ್ಯಾಲೆಟ್ ನೋಡಿ.',
      totalListings: 'ಒಟ್ಟು ಬೆಳೆ ಪಟ್ಟಿಗಳು',
      activeBids: 'ಸಕ್ರಿಯ ಬಿಡ್‌ಗಳು',
      completedSales: 'ಪೂರ್ಣಗೊಂಡ ಮಾರಾಟಗಳು',
      rewardPoints: 'ಬಹುಮಾನ ಅಂಕಗಳು',
      availableCrops: 'ಲಭ್ಯವಿರುವ ಬೆಳೆಗಳು',
      acceptedBids: 'ಸ್ವೀಕೃತ ಬಿಡ್‌ಗಳು',
      purchaseCount: 'ದಾಖಲಿತ ಖರೀದಿಗಳು',
      demoWalletBalance: 'ಡೆಮೊ ವ್ಯಾಲೆಟ್ ಬಾಕಿ',
      quickListCrop: 'ಹೊಸ ಬೆಳೆ ಸೇರಿಸಿ',
      quickBrowseMarket: 'ಮಾರುಕಟ್ಟೆ ನೋಡಿ',
      recentTransactions: 'ಇತ್ತೀಚಿನ ವಹಿವಾಟುಗಳು',
      pendingBidsTitle: 'ಪರಿಶೀಲನೆಗೆ ಬಾಕಿ ಇರುವ ಬಿಡ್‌ಗಳು',
      demoFlowTitle: '8-ಹಂತದ ಸಂಪೂರ್ಣ ಡೆಮೊ ಪ್ರಕ್ರಿಯೆ',
      demoFlowDesc: 'ರೈತರಿಂದ ಖರೀದಿದಾರರ ವ್ಯಾಪಾರದ ಸಂಪೂರ್ಣ ಹಂತಗಳನ್ನು ಇಲ್ಲಿ ಗಮನಿಸಿ.',
    },
    marketplace: {
      title: 'ಬೆಳೆ ಮಾರುಕಟ್ಟೆ',
      subtitle: 'ನೇರ ರೈತ ಬೆಳೆಗಳನ್ನು ಹುಡುಕಿ ಮತ್ತು ಸ್ಪರ್ಧಾತ್ಮಕ ಬಿಡ್ ಸಲ್ಲಿಸಿ.',
      searchPlaceholder: 'ಬೆಳೆ, ಗ್ರಾಮ ಅಥವಾ ರೈತರ ಹೆಸರು ಹುಡುಕಿ...',
      allCategories: 'ಎಲ್ಲಾ ವರ್ಗಗಳು',
      locationFilter: 'ಜಿಲ್ಲೆ ಅಥವಾ ರಾಜ್ಯ...',
      maxPriceFilter: 'ಗರಿಷ್ಠ ಬೆಲೆ (₹)',
      expectedPrice: 'ನಿರೀಕ್ಷಿತ ಬೆಲೆ',
      highestBid: 'ಗರಿಷ್ಠ ಬಿಡ್',
      noBidsYet: 'ಇನ್ನೂ ಬಿಡ್‌ಗಳಿಲ್ಲ',
      viewAndBid: 'ವಿವರ ನೋಡಿ ಮತ್ತು ಬಿಡ್ ಮಾಡಿ',
      bidsCount: 'ಬಿಡ್‌ಗಳು',
      sampleTag: 'ಮಾದರಿ ಪಟ್ಟಿ',
    },
    common: {
      save: 'ಉಳಿಸಿ',
      cancel: 'ರದ್ದುಮಾಡಿ',
      confirm: 'ದೃಢೀಕರಿಸಿ',
      accept: 'ಬಿಡ್ ಸ್ವೀಕರಿಸಿ',
      reject: 'ತಿರಸ್ಕರಿಸಿ',
      submitBid: 'ಬಿಡ್ ಸಲ್ಲಿಸಿ',
      loading: 'ಲೋಡ್ ಆಗುತ್ತಿದೆ...',
      noData: 'ಇನ್ನೂ ಯಾವುದೇ ದಾಖಲೆಗಳಿಲ್ಲ.',
      english: 'English',
      kannada: 'ಕನ್ನಡ',
    },
  },
};
