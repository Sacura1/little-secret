// Local-only examples. Vite removes these fixtures from the normal production build.
export const demoGifts = [
  {
    id: 'dinner', label: 'A dinner invitation', description: 'A memory to make together.',
    type: 'treat', title: 'Dinner on me',
    message: 'Your favourite place. My treat.\nFriday evening, just the two of us.\nYou choose dessert.',
    from: 'Maya', to: 'Sam', question: 'What do I always order?', answer: 'Hot chocolate',
    hint: 'Something warm, chocolatey, and usually topped with marshmallows.', code: '', url: '',
  },
  {
    id: 'bookshop', label: 'A bookshop gift card', description: 'A little something for their next chapter.',
    type: 'card', title: 'Your next chapter',
    message: 'A little bookshop treat for your ever-growing reading pile.\nChoose a story. Get wonderfully lost.\nSample gift card — no monetary value.',
    from: 'Noah', to: 'Luna', question: 'Where could you happily spend all afternoon?', answer: 'Bookshop',
    hint: 'Shelves of stories, and that new-book smell.', code: 'SAMPLE-BOOKS-2026', url: '',
  },
  {
    id: 'present', label: 'A present under the tree', description: 'The clue leads to something real.',
    type: 'physical', title: 'The little red box',
    message: 'Your cosy Christmas jumper is waiting under the tree.\nLook for the little red box with the cream ribbon.\nMade for chilly evenings and very long hugs.',
    from: 'Alex', to: 'Ari', question: 'What colour do you always wear at Christmas?', answer: 'Red',
    hint: 'The same colour as the bunny’s Christmas hat.', code: '', url: '',
  },
];
