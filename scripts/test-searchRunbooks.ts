import { searchRunbooks } from '../src/lib/tools/searchRunbooks';

async function test() {
  const query = 'PostgreSQL connection pool exhausted';
  console.log('Searching runbooks for query:', query);
  const res = await searchRunbooks({ query });
  console.log('storageEngineUsed:', res.storageEngineUsed);
  console.log('embeddingStatus:  ', res.embeddingStatus);
  console.log('Chunks retrieved: ', res.chunks.length);
  if (res.chunks.length > 0) {
    console.log('Top chunk:        ', res.chunks[0].documentId, res.chunks[0].documentTitle, 'score:', res.chunks[0].score, 'vectorScore:', res.chunks[0].vectorScore);
  }
}

test().catch(console.error);
