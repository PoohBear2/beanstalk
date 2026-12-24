import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Chip, ChipRow, ListRow } from '@/design/food-ui';
import { Button, Card, Label, Screen, Text, TextField, Title } from '@/design/ui';
import { ANSWERS, STARTERS, TOPICS, searchAnswers, type Topic } from '@/features/coach/answers';

export default function Ask() {
  const [query, setQuery] = useState('');
  const [topic, setTopic] = useState<Topic>();
  const [openId, setOpenId] = useState<string>();
  const browsing = query.trim() === '' && !topic;
  const list = browsing ? STARTERS.map((id) => ANSWERS.find((a) => a.id === id)!) : searchAnswers(query, topic);
  const open = ANSWERS.find((a) => a.id === openId);

  return (
    <Screen footer={<Button kind="ghost" testID="ask-close" label="Done" onPress={() => router.back()} />}>
      <Title>Ask the coach</Title>
      <Text soft>Written answers that stick to the evidence. Not medical advice; a doctor knows your own case.</Text>
      <TextField testID="ask-search" placeholder="Type a question" value={query} onChange={(q) => { setQuery(q); setOpenId(undefined); }} />
      <ChipRow>
        {TOPICS.map((t) => <Chip key={t.value} testID={`topic-${t.value}`} label={t.label} selected={topic === t.value} onPress={() => { setTopic(topic === t.value ? undefined : t.value); setOpenId(undefined); }} />)}
      </ChipRow>

      {open ? (
        <Card tone="green">
          <Label>{open.q}</Label>
          {open.a.map((line) => <Text key={line} testID="ask-answer">{line}</Text>)}
          {open.link ? <Button kind="soft" testID="ask-link" label={open.link.label} onPress={() => router.push(open.link!.href as Href)} /> : null}
        </Card>
      ) : null}

      <Card>
        <Label>{browsing ? 'People often ask' : `${list.length} ${list.length === 1 ? 'answer' : 'answers'}`}</Label>
        {list.map((a) => <ListRow key={a.id} testID={`q-${a.id}`} title={a.q} selected={a.id === openId} onPress={() => setOpenId(a.id)} />)}
        {list.length === 0 ? <Text soft testID="ask-empty">Nothing on that yet. Try fewer words, or pick a topic.</Text> : null}
      </Card>
    </Screen>
  );
}
