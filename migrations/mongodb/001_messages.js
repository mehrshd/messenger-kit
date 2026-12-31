export async function up(db) {
  await db.collection('messages').createIndex(
    { conversationId: 1, _id: -1 },
    { name: 'conversationId_id_desc' }
  )
}
