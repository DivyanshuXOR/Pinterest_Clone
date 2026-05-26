// Curated pin data using picsum.photos for diverse imagery
const categories = [
  'All', 'Today', 'Architecture', 'Art', 'Nature', 'Food', 'Travel',
  'Fashion', 'Photography', 'Interior', 'Animals', 'DIY', 'Fitness'
];

const authorNames = [
  'Emma Wilson', 'Alex Chen', 'Sofia Rivera', 'James Park',
  'Olivia Smith', 'Liam Johnson', 'Mia Garcia', 'Noah Brown',
  'Ava Martinez', 'Lucas Taylor', 'Isabella Davis', 'Mason Lee',
  'Charlotte White', 'Ethan Harris', 'Amelia Clark', 'Logan Lewis'
];

const pinTitles = [
  'Minimal interior design inspiration',
  'Beautiful sunset over the mountains',
  'Cozy autumn vibes ☕',
  'Modern architecture masterpiece',
  'Aesthetic room makeover ideas',
  'Dreamy travel destinations',
  'Delicious homemade pasta recipe',
  'Street photography at its finest',
  'Stunning floral arrangements',
  'DIY home decor on a budget',
  'Cute animal moments 🐾',
  'Fashion outfit of the day',
  'Abstract art collection',
  'Healthy meal prep ideas',
  'Minimalist workspace setup',
  'Tropical paradise getaway',
  'Vintage aesthetic mood board',
  'Creative photography tips',
  'Luxury bathroom design',
  'Botanical garden beauty',
  'Urban exploring adventures',
  'Handmade jewelry designs',
  'Colorful wall mural art',
  'Weekend hiking trails',
  'Scandinavian home style',
  'Artisan coffee culture',
  'Coastal living inspiration',
  'Night sky photography',
  'Plant-based recipes',
  'Mid-century modern furniture',
  'Mountain cabin retreat',
  'Watercolor painting tutorial',
  'Street style fashion week',
  'Zen garden landscaping',
  'Pottery and ceramics art',
  'Golden hour portraits',
  'Rustic farmhouse kitchen',
  'Tropical fruit smoothie bowls',
  'Contemporary art gallery',
  'Boho chic wedding ideas'
];

const descriptions = [
  'Discover the beauty of simplicity in every corner of your home.',
  'Nature never ceases to amaze with its breathtaking views.',
  'Finding comfort and warmth in the little things.',
  'Where form meets function in the most stunning ways.',
  'Transform your space into something truly special.',
  'Explore the world one destination at a time.',
  'Simple ingredients, extraordinary flavors.',
  'Capturing life through a different lens.',
  'The art of arranging nature\'s most beautiful creations.',
  'Creativity doesn\'t have to break the bank.',
];

const heights = [280, 320, 360, 400, 450, 340, 300, 380, 420, 350, 310, 440];

function generatePins(count = 60) {
  const pins = [];
  for (let i = 0; i < count; i++) {
    const h = heights[i % heights.length];
    const authorIndex = i % authorNames.length;
    const seed = 100 + i;
    pins.push({
      id: `pin-${i}`,
      imageUrl: `https://picsum.photos/seed/${seed}/400/${h}`,
      title: pinTitles[i % pinTitles.length],
      description: descriptions[i % descriptions.length],
      author: {
        name: authorNames[authorIndex],
        avatar: `https://i.pravatar.cc/100?img=${(authorIndex % 70) + 1}`,
        followers: `${Math.floor(Math.random() * 500 + 10)}k`,
      },
      saves: Math.floor(Math.random() * 5000 + 100),
      comments: Math.floor(Math.random() * 50),
      category: categories[Math.floor(Math.random() * (categories.length - 2)) + 2],
      height: h,
    });
  }
  return pins;
}

export { categories, generatePins };
