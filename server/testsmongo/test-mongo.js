import { MongoClient } from 'mongodb';

const uri =
  'mongodb+srv://kedharub1818_db_user:DUfandDTDcMz72ab@cluster0.qp6qacc.mongodb.net/classsync?retryWrites=true&w=majority&appName=Cluster0';

try {
  const client = new MongoClient(uri);

  await client.connect();

  console.log('✅ Connected successfully');

  await client.close();
} catch (err) {
  console.error('❌ Error:', err);
}