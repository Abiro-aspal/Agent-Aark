// Custom dev server launcher ensuring all child worker threads get 4GB heap
process.env.NODE_OPTIONS = `${process.env.NODE_OPTIONS || ''} --max-old-space-size=4096`.trim();
require('../node_modules/next/dist/bin/next');

