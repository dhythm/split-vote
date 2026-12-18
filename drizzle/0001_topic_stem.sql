ALTER TABLE topics ADD COLUMN stem TEXT;
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '有名になる', optionB = '平凡に幸せに暮らす' WHERE slug = 'classic-50';
--> statement-breakpoint
UPDATE topics SET stem = '行くなら', optionA = '宇宙', optionB = '深海' WHERE slug = 'classic-49';
--> statement-breakpoint
UPDATE topics SET stem = 'もらえるなら', optionA = '1億円を一括', optionB = '毎月30万円を一生' WHERE slug = 'classic-48';
--> statement-breakpoint
UPDATE topics SET stem = '宝くじが当たったら', optionA = '仕事を辞める', optionB = '続ける' WHERE slug = 'classic-47';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '空を飛べる', optionB = '透明になれる' WHERE slug = 'classic-46';
--> statement-breakpoint
UPDATE topics SET stem = '行けるなら', optionA = '過去', optionB = '未来' WHERE slug = 'classic-45';
--> statement-breakpoint
UPDATE topics SET stem = 'ゲームは', optionA = 'スマホ', optionB = '据え置き・PC' WHERE slug = 'classic-44';
--> statement-breakpoint
UPDATE topics SET stem = 'スポーツ観戦は', optionA = '現地', optionB = 'テレビ・配信' WHERE slug = 'classic-43';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = 'キャンプ', optionB = 'グランピング' WHERE slug = 'classic-42';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = 'スキー', optionB = 'スノーボード' WHERE slug = 'classic-41';
--> statement-breakpoint
UPDATE topics SET stem = '旅行は', optionA = '計画派', optionB = '行き当たりばったり' WHERE slug = 'classic-40';
--> statement-breakpoint
UPDATE topics SET stem = '飛行機は', optionA = '窓側', optionB = '通路側' WHERE slug = 'classic-39';
--> statement-breakpoint
UPDATE topics SET stem = 'SNSは', optionA = '見る専', optionB = '投稿する' WHERE slug = 'classic-38';
--> statement-breakpoint
UPDATE topics SET stem = '本は', optionA = '小説', optionB = 'ノンフィクション' WHERE slug = 'classic-37';
--> statement-breakpoint
UPDATE topics SET stem = '勉強は', optionA = '朝', optionB = '夜' WHERE slug = 'classic-36';
--> statement-breakpoint
UPDATE topics SET stem = '会議は', optionA = '対面', optionB = 'オンライン' WHERE slug = 'classic-35';
--> statement-breakpoint
UPDATE topics SET stem = 'ニュースは', optionA = 'テレビ・新聞', optionB = 'SNS・ネット' WHERE slug = 'classic-34';
--> statement-breakpoint
UPDATE topics SET stem = '昼寝は', optionA = 'する', optionB = 'しない' WHERE slug = 'classic-33';
--> statement-breakpoint
UPDATE topics SET stem = '手帳・メモは', optionA = '紙', optionB = 'アプリ' WHERE slug = 'classic-32';
--> statement-breakpoint
UPDATE topics SET stem = '財布は', optionA = '長財布', optionB = '二つ折り・小さめ' WHERE slug = 'classic-31';
--> statement-breakpoint
UPDATE topics SET stem = '掃除は', optionA = '毎日少しずつ', optionB = '週末にまとめて' WHERE slug = 'classic-30';
--> statement-breakpoint
UPDATE topics SET stem = '洗濯物は', optionA = '外干し', optionB = '部屋干し・乾燥機' WHERE slug = 'classic-29';
--> statement-breakpoint
UPDATE topics SET stem = '買い物は', optionA = '実店舗', optionB = 'ネット通販' WHERE slug = 'classic-28';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '在宅勤務', optionB = '出社' WHERE slug = 'classic-27';
--> statement-breakpoint
UPDATE topics SET stem = 'お酒は', optionA = 'ビール', optionB = 'ハイボール' WHERE slug = 'classic-26';
--> statement-breakpoint
UPDATE topics SET stem = 'コーヒーは', optionA = 'ブラック', optionB = 'ミルク入り' WHERE slug = 'classic-25';
--> statement-breakpoint
UPDATE topics SET stem = '目玉焼きは', optionA = '半熟', optionB = 'しっかり焼く' WHERE slug = 'classic-24';
--> statement-breakpoint
UPDATE topics SET stem = '納豆に卵は', optionA = '入れる', optionB = '入れない' WHERE slug = 'classic-23';
--> statement-breakpoint
UPDATE topics SET stem = '唐揚げにレモンは', optionA = 'かける', optionB = 'かけない' WHERE slug = 'classic-22';
--> statement-breakpoint
UPDATE topics SET stem = 'おにぎりの海苔は', optionA = 'パリパリ', optionB = 'しっとり' WHERE slug = 'classic-21';
--> statement-breakpoint
UPDATE topics SET stem = '桜餅は', optionA = '関東風（長命寺）', optionB = '関西風（道明寺）' WHERE slug = 'classic-20';
--> statement-breakpoint
UPDATE topics SET stem = '味噌汁は', optionA = '赤味噌', optionB = '白味噌' WHERE slug = 'classic-19';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = 'こたつ', optionB = 'エアコン暖房' WHERE slug = 'classic-18';
--> statement-breakpoint
UPDATE topics SET stem = '正月は', optionA = '家でゆっくり', optionB = '旅行に出る' WHERE slug = 'classic-17';
--> statement-breakpoint
UPDATE topics SET stem = 'ラーメンは', optionA = '細麺', optionB = '太麺' WHERE slug = 'classic-16';
--> statement-breakpoint
UPDATE topics SET stem = 'カレーは', optionA = '辛口', optionB = '甘口' WHERE slug = 'classic-15';
--> statement-breakpoint
UPDATE topics SET stem = '暮らすなら', optionA = '都会', optionB = '田舎' WHERE slug = 'classic-14';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '現金', optionB = 'キャッシュレス' WHERE slug = 'classic-13';
--> statement-breakpoint
UPDATE topics SET stem = '連絡は', optionA = '電話', optionB = 'チャット' WHERE slug = 'classic-12';
--> statement-breakpoint
UPDATE topics SET stem = 'お風呂は', optionA = '夜', optionB = '朝' WHERE slug = 'classic-11';
--> statement-breakpoint
UPDATE topics SET stem = '目玉焼きには', optionA = '醤油', optionB = 'ソース' WHERE slug = 'classic-10';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '夏', optionB = '冬' WHERE slug = 'classic-9';
--> statement-breakpoint
UPDATE topics SET stem = '移動は', optionA = '電車', optionB = '車' WHERE slug = 'classic-8';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '紙の本', optionB = '電子書籍' WHERE slug = 'classic-7';
--> statement-breakpoint
UPDATE topics SET stem = '映画は', optionA = '映画館', optionB = '家で配信' WHERE slug = 'classic-6';
--> statement-breakpoint
UPDATE topics SET stem = '朝食は', optionA = 'ごはん', optionB = 'パン' WHERE slug = 'classic-5';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '海', optionB = '山' WHERE slug = 'classic-4';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '朝型', optionB = '夜型' WHERE slug = 'classic-3';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = '犬', optionB = '猫' WHERE slug = 'classic-2';
--> statement-breakpoint
UPDATE topics SET stem = NULL, optionA = 'きのこの山', optionB = 'たけのこの里' WHERE slug = 'classic-1';
