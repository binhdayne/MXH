# Entity Atlas · Chân dung thực thể trên đồ thị Thế chiến II

Ứng dụng phân tích chính khách, đảng, chính phủ và sự kiện trong corpus Wikipedia về giai đoạn 1939–1945. Snapshot được xuất từ nhãn `WWII` trong Neo4j. Các ứng viên bầu cử được giữ theo nguồn. Vị trí trong đồ thị không thể thay thế đánh giá ảnh hưởng lịch sử.

**Sinh viên:** Dương Thanh Bình — 23020516; Nguyễn Hải Dương — 23020523.

## Chạy ngay

Cần Python 3.10+. Giao diện và dữ liệu đã tính sẵn dùng thư viện chuẩn, không cần Neo4j hoặc mô hình để xem.

```powershell
python server.py
```

Mở http://127.0.0.1:8765. Tìm tên hoặc bấm một nút để xem hồ sơ. Lọc 1–3 bước và dấu quan hệ; chọn giới hạn 90, 180 hoặc 350 nút cho mạng lân cận. Các số liệu chính xác nằm trong `analysis.json`.

## Khám phá đồ thị

- **Mạng quan hệ:** bố trí bằng lực đẩy và chống va chạm giữa các nút. Nhãn tự chọn vị trí đủ chỗ; rê chuột lên nút để đọc tên đầy đủ. Rê chuột lên đường nối để xem loại quan hệ (tiếng Việt và mã cạnh), hai đầu mút, chiều, năm và dấu. Nếu nhiều bản ghi cùng nối hai nút, tooltip liệt kê tối đa ba bản ghi và thông báo số còn lại. Kéo một nút để tách vị trí, kéo nền để di chuyển, cuộn chuột hoặc dùng nút +/− để phóng to, thu nhỏ.
- **Toàn cảnh mạng:** mặc định hiển thị đủ 3.122 nút và 7.117 cạnh, gồm cả nút cô lập. Có thể lọc loại thực thể, cộng đồng, loại quan hệ, dấu và năm; số nút/cạnh đang hiển thị luôn được cập nhật. Khi lọc quan hệ hoặc năm, chỉ giữ các nút tham gia cạnh phù hợp.
- **Chủ đề Wikipedia:** `dist/wiki-topics.json` bổ sung 30 thực thể và 25 cạnh về dân thường, khoa học, văn kiện, hậu phương, Việt Nam và hải chiến. Mỗi cạnh dẫn tới bài viết dùng để biên soạn.
- **Dữ liệu lịch sử mở rộng:** 18 nút sự kiện mới, 18 địa điểm, 3 chính phủ và 1 nhân vật, với 64 cạnh `OCCURRED_AT`, `PARTICIPATED_IN` và `PROCLAIMED_AT`. Các cạnh này mang dấu bối cảnh và có bằng chứng nguồn. Chúng được ghép vào snapshot Atlas sau khi xuất Neo4j và chưa thuộc mẫu đánh giá precision của đồ án. Danh sách bên tham gia phản ánh những bên hiện có trong dữ liệu Atlas.
- Tìm tên trong toàn cảnh để đưa nút vào giữa màn hình. Nếu nút nằm ngoài bộ lọc, ứng dụng xóa bộ lọc để hiển thị nút đó. Bấm nút để xem chỉ số và láng giềng; bấm **Mở hồ sơ** hoặc bấm đúp nút để mở hồ sơ chi tiết. Bấm cạnh để đọc quan hệ và nguồn.
- **Vừa khung** đưa mạng vào khung nhìn; **Bố trí lại** khôi phục bố cục; **Mở rộng** mở khung lớn, Escape để thu gọn. Khi canvas được chọn, dùng +/−, các phím mũi tên và phím 0 để điều khiển.

Trang mở đầu **Tìm hiểu Thế chiến II** có tám nhóm chủ đề, nguồn tham khảo và tra cứu trực tiếp Wikipedia tiếng Việt/Anh. Yêu cầu tìm kiếm được trình duyệt gửi tới Wikipedia khi bấm tra cứu. **Toàn cảnh mạng** là mục khám phá tập dữ liệu quan hệ chính trị hiện có. Chọn một kết quả tìm kiếm, bấm đúp vào một nút hoặc bấm **Mở hồ sơ** trong khung chi tiết để xem hồ sơ thực thể. Trong hồ sơ, bấm **Quay lại toàn cảnh** để trở về đồ thị toàn mạng. Mục **Hỏi đáp** lưu các lượt trao đổi trong phiên hiện tại. Hỏi “Adolf Hitler là ai?” để xem phần giới thiệu dựa trên tối đa ba quan hệ có nguồn. Câu nối tiếp như “Ông ấy có liên hệ gì với Stalin?” dùng thực thể đã xác định trong cuộc hội thoại. Khung đồ thị mặc định ẩn, tự mở khi câu trả lời có cạnh được trích và có thể đóng bằng nút ở góc trên bên phải. Bấm **Xem đồ thị** ở lượt trước để mở lại kết quả tương ứng. Câu trả lời chỉ có chỉ số sẽ không tự mở khung đồ thị.

Bố cục web dùng các thành phần HTML/CSS của [Tabler Core 1.4.0](https://github.com/tabler/tabler), lưu tại `dist/vendor/tabler/`. Kết quả đối chiếu và nhật ký mô hình được lưu trong thư mục `evaluation/`.

Giao diện dùng Canvas và [D3 7.9.0](https://d3js.org/d3-force) được lưu trong `dist/vendor/`, không phụ thuộc CDN khi chạy. Bố cục toàn mạng được tính sẵn theo các cộng đồng để tránh chạy mô phỏng lớn khi mở trang; vị trí và khoảng cách trên hình chỉ phục vụ hiển thị, không thay đổi cạnh hay các chỉ số phân tích.

Sau khi xuất lại `dist/graph.json`, cần Node.js 18+ để tạo lại bố cục khớp snapshot và chạy kiểm thử:

```powershell
node build_layout.cjs
node --test test_network.cjs test_qa.cjs test_explore.cjs test_explore_ui.cjs
```

`dist/layout.json` chứa tọa độ, ID và SHA-256 của graph gốc. Kiểm thử kiểm tra toàn bộ nút/cạnh, tính nhất quán của bộ lọc, bố cục, nhãn và các câu hỏi GraphRAG hiện có.

## Cỗ máy thời gian và kiểm chứng cạnh

Trong **Toàn cảnh mạng**, chọn năm bằng thanh trượt hoặc bấm **Phát 1939–1945**. Có thể đổi tốc độ, lặp lại và quay về toàn giai đoạn. Phát tự dừng khi chuyển trang, mở bằng chứng, ẩn tab hoặc đến 1945 (nếu không bật lặp).

- **Trong năm:** sự kiện chỉ hiện tại năm ghi trong bản ghi; quan hệ có start_year/end_year hiện trong cả nhiệm kỳ. Không kéo dài các sự kiện một năm sang những năm sau. Cạnh thiếu thời gian bị bỏ qua và được thống kê.
- **Lịch sử đến năm:** giữ bản ghi sự kiện đã xảy ra và nhiệm kỳ đã bắt đầu, kể cả đã kết thúc; đây không phải mạng quan hệ đang có hiệu lực.
- **Xem thay đổi và bằng chứng:** so với năm liền trước trong cùng bộ lọc; năm 1939 là khung đầu, không giả định mạng trước đó trống. Cạnh không còn trên khung không đủ chứng minh quan hệ đã kết thúc. Bấm bản ghi để đối chiếu nguồn.

Bố cục giữ cùng hệ tọa độ khi đổi năm. Các điểm PageRank, k-core và cộng đồng hiển thị là chỉ số toàn mạng, chưa tính lại theo năm.

Bấm cạnh trên mạng lân cận/toàn cảnh hoặc nút **Xem bằng chứng** trong danh sách bằng chứng để mở hộp đối chiếu. Hộp hiển thị thực thể, loại quan hệ, thời gian, dấu, liên kết Wikipedia và trích dẫn nếu có. Khi một cặp có nhiều quan hệ, dùng danh sách chọn để xem từng bản ghi.


### Bản đồ sự kiện

Mở **Bản đồ lịch sử** để xem tám hội nghị và lễ ký đã có trong đồ thị, lọc theo năm, nơi diễn ra hoặc bên tham gia. Nhấn dấu trên bản đồ hoặc chọn dòng sự kiện để xem nguồn, vai trò và mở hồ sơ/đồ thị tương ứng. Chọn lớp **Nhóm node theo quốc gia** để khám phá chính khách, đảng phái và chính phủ theo dữ liệu toàn kỳ. Bộ lọc năm và chế độ thời gian được dùng chung với **Cỗ máy thời gian**.

`dist/historical-events.json` lưu ngày, vị trí tham chiếu, tóm tắt, nguồn Wikipedia và bên tham gia. Tọa độ ở cấp thành phố hoặc xấp xỉ địa điểm hội nghị. Các nhóm chính trị đặc thù như chính quyền Uông Tinh Vệ được ghi riêng. Bản đồ dùng lớp đất liền [Natural Earth 1:110m](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/) từ [bản phát hành 5.1.2](https://github.com/nvkelso/natural-earth-vector/tree/v5.1.2), thuộc [phạm vi công cộng](https://www.naturalearthdata.com/about/terms-of-use/). Lớp này chỉ mô tả đường bờ biển, chưa có đường biên giới theo năm. Mô-đun bản đồ đọc các cạnh và ID từ snapshot để mở lại nguồn trong Kính lúp bằng chứng.

## Triển khai theo đề cuối kỳ

| Yêu cầu | Triển khai | Bằng chứng / giới hạn |
| --- | --- | --- |
| Corpus làm giàu | 24 đoạn từ 4 bài Wikipedia, URL phiên bản và SHA-256 | Tách theo bài trong corpus/paragraphs.jsonl |
| Nhận dạng thực thể | Qwen trích Person, Party, Government, Event | JSON có cấu trúc; đối chiếu ID trước khi liên kết |
| Nhận dạng cạnh | Ontology có dấu, năm và đoạn trích | Kiểm tra quote, endpoint, loại, dấu và năm |
| Đánh giá | Audit bảng, công cụ precision/recall/F1 NER và RE | 200/200 chỉ thuộc hai loại cạnh bảng |
| Thế giới nhỏ | Khoảng cách chính xác, ER và đối chứng bảo toàn bậc | Chưa đủ bằng chứng kết luận chắc chắn |
| PageRank | α=0,85, toàn mạng và chỉ cạnh dương | Đồ thị đơn vô hướng, không dùng trọng số âm |
| Cộng đồng / hạt nhân | Louvain seed 1945, modularity, k-core | Hạt nhân theo PageRank trong cộng đồng |
| SLM ≤9B | Qwen2.5-3B-Instruct, 3,09B, Q4_K_M | llama.cpp CPU hoặc Ollama |
| GraphRAG, multi-hop | BFS tối đa 4 bước → bằng chứng cạnh → Qwen diễn giải | Giữ chiều, nguồn và năm |
| Hồ sơ node | Chỉ số, đồ thị, thời gian, nguồn, JSON | Không tự bổ sung tiểu sử không có nguồn |

## Qwen 3B trên Windows x64

Tải khoảng 2,13 GB từ các kho chính thức; kiểm tra SHA-256 của runtime và trọng số. Không cài toàn cục.

```powershell
python setup_model.py
.\Start-App.ps1
```

Nếu PowerShell không cho chạy script, dùng hai terminal với các lệnh sau, không cần đổi chính sách hệ thống.

```powershell
.\runtime\bin\llama-server.exe -m .\runtime\qwen2.5-3b-instruct-q4_k_m.gguf --host 127.0.0.1 --port 18080 -c 4096 -t 4 --jinja
```

```powershell
$env:ATLAS_LLM_BACKEND = 'llama'
python server.py
```

Atlas tự phát hiện Qwen đang chạy qua llama.cpp hoặc Ollama cục bộ. Biến `ATLAS_LLM_BACKEND` cho phép chọn một dịch vụ cụ thể.

Có thể thay bằng Ollama:

```powershell
ollama pull qwen2.5:3b
$env:ATLAS_LLM_BACKEND = 'ollama'
python server.py
```

Bản Sites phục vụ giao diện và snapshot tĩnh. Trích xuất và sinh câu trả lời Qwen dùng bản cục bộ qua server.py. Trọng số không đưa lên Git hoặc ZIP. `Start-App.ps1 -RuntimeDirectory 'đường dẫn runtime'` cho phép dùng lại trọng số đã tải. Log ở `.logs/`.

## API mô hình cho Hỏi đáp trên localhost

Atlas hỗ trợ nhà cung cấp có HTTPS Chat Completions. Ví dụ cấu hình [Ministral 3 8B trên Mistral API](https://docs.mistral.ai/models/ministral-3-8b-25-12). Trên Windows, chạy `python server.py --mistral --port 8766` trong thư mục dự án. Python hỏi khóa và mở bản API ở cổng 8766. Nếu cần cấu hình thủ công hoặc dùng nhà cung cấp khác, dùng mẫu bên dưới.

```powershell
$env:ATLAS_LLM_BACKEND = 'api'
$env:ATLAS_API_BASE_URL = 'https://api.mistral.ai/v1'
$env:ATLAS_API_MODEL = 'ministral-8b-2512'
$secret = Read-Host 'API key của Mistral' -AsSecureString
$env:ATLAS_API_KEY = [pscredential]::new('atlas', $secret).GetNetworkCredential().Password
python server.py
```

Khóa chỉ có trong môi trường của phiên máy chủ. Với nhà cung cấp khác, đổi URL cơ sở, tên model và khóa tương ứng. Khi bấm **Diễn giải bằng AI**, Atlas gửi câu hỏi cùng các dữ kiện trích từ những cạnh đã kiểm tra đến API. Câu trả lời tức thì và đồ thị tiếp tục chạy cục bộ. Làm giàu dữ liệu từ văn bản tiếp tục dùng Qwen cục bộ.

## Pipeline chạy lại

```powershell
python -m pip install -r requirements.txt
python collect_corpus.py
python enrich_batch.py --split development --limit 3
python enrich_batch.py --split held_out --limit 3
python -m unittest test_graph.py
```

Kết quả batch lưu raw của mô hình, đề xuất qua kiểm tra, đề xuất bị loại và thời gian. Không tự ghi đề xuất vào Neo4j. `apply_reviewed.py` chỉ nhận tệp có người duyệt, ID hai đầu và bằng chứng. Sau khi nạp chạy `python export_graph.py`, rồi `python expand_history.py`, `python analyze.py` và `node build_layout.cjs`. Endpoint mặc định HTTP 127.0.0.1:17474, database neo4j, theo cấu hình cục bộ đã có của đồ án. Instance khác cần cấu hình endpoint và xác thực tương ứng.

## Định nghĩa chỉ số

- Đồ thị đơn vô hướng không trọng số gộp cạnh song song, bỏ self-loop để phân tích cấu trúc. Snapshot giữ đầy đủ dấu và chiều gốc.
- PageRank dùng power iteration, teleportation đều, phân phối lại dangling, α=0,85 và tolerance 10⁻¹². Nhánh cạnh dương vẫn giữ mọi nút.
- BFS từ mọi nút tính khoảng cách chính xác. Mạng rời nhau nên báo riêng LCC, các cặp đến được và tỷ lệ cặp đến được.
- Đối chứng gồm 20 mạng G(n,m) (seed 41–60) và 20 mạng đổi cạnh bảo toàn bậc (seed 1941–1960). Với G(n,m), phép đo dùng thành phần lớn nhất của mỗi mẫu. Với đổi cạnh, chương trình dùng thành phần lớn nhất của Atlas, đề nghị 5 lần số cạnh phép đổi và kiểm tra lại bậc cùng tính liên thông. Số mẫu và khoảng dao động được lưu trong `analysis.json`. Đây là đối chiếu thăm dò.
- Louvain seed 1945. Hạt nhân là nút PageRank cao nhất của cộng đồng. k-core mô tả lõi cấu trúc, không phải điểm ảnh hưởng chính trị.

## GraphRAG và tính kiểm chứng

### Hỏi đáp ngay trên web

Nút **Trả lời từ đồ thị** xử lý trực tiếp snapshot trong trình duyệt, hoạt động trên cả Sites và localhost. Có thể nhập câu hỏi có dấu hoặc không dấu, nhấn Enter hoặc chọn câu hỏi mẫu. Shift+Enter để xuống dòng.

- “Hitler tuyên chiến với ai năm 1941?” lọc đúng loại cạnh, chiều và năm.
- “Hitler và Stalin có mối liên hệ gì?” truy xuất tối đa bốn bước, giữ chiều gốc và nguồn.
- “PageRank của Hitler là bao nhiêu?”, “Hitler thuộc cộng đồng nào?” đọc chỉ số đã tính.
- “Dòng thời gian của Hitler năm 1941” lọc bằng chứng theo năm.

Có thể hỏi ngắn như “Stalin với Soviet”, “Germany với Soviet năm 1941” hoặc “Quan hệ của Hiter là Germany”. Trong phạm vi corpus Thế chiến II, Germany được liên kết với Nazi Germany; Soviet/USSR với Soviet Union; Hiter/Hitller với Adolf Hitler. Chương trình chỉ dùng những biến thể tên đã khai báo, không tự đoán mọi lỗi chính tả.

Kết quả phân biệt cạnh trực tiếp với đường liên hệ gián tiếp. Khi có nhiều bản ghi trực tiếp giữa cùng cặp nút, hiển thị các loại quan hệ và năm khác nhau (tối đa 20). Đã bổ sung cạnh Hitler → LED_GOVERNMENT → Nazi Germany từ Wikipedia (infobox nhiệm kỳ Thủ tướng 1933–1945), lưu bằng chứng trong evaluation/leadership_additions.json. Cạnh có start_year/end_year và ngày bắt đầu/kết thúc; year=1939 chỉ là mốc đầu phạm vi nghiên cứu. Bộ lọc năm xét cả nhiệm kỳ. Nguồn được trợ lý kiểm tra; vẫn chờ hai sinh viên kiểm chứng độc lập.

Đây là hỏi đáp theo các mẫu truy vấn có kiểm soát trên graph, không phải mô hình sinh ngôn ngữ trên cloud. Các câu chưa hỗ trợ, tên trùng và đường đi thiếu bằng chứng được thông báo rõ. Nhập tên hai thực thể trực tiếp trong câu hỏi, ví dụ “Hitler và Stalin có mối liên hệ gì?”. Có thể hỏi “Quan hệ với Stalin” để dùng thực thể hồ sơ đang mở làm đầu còn lại. Câu hỏi trống sẽ yêu cầu nhập nội dung.


Nút **Diễn giải bằng AI** chỉ hiện trên localhost sau khi có kết quả đường đi hoặc hồ sơ có cạnh nguồn. Bản web không hiển thị nút gọi dịch vụ cục bộ không thể truy cập. Kiểm thử hỏi đáp: `node --test test_qa.cjs` (Node.js 18+).

Client truy xuất đường ngắn nhất tối đa 4 cạnh. Máy chủ xác minh ID cạnh trong snapshot và dùng đúng thứ tự bằng chứng đang hiển thị. Với hồ sơ, các cạnh phải thuộc thực thể được hỏi. Cạnh giữ chiều gốc ngay cả khi BFS đi ngược. Qwen nhận bằng chứng truy xuất; server kiểm tra số citation có thuộc context. Kiểm tra số citation không bảo đảm đúng ngữ nghĩa. Khi không có đường đi, server từ chối trả lời dựa trên graph.

Đây là GraphRAG theo đường đi trên đồ thị tri thức cục bộ, không phải toàn bộ pipeline Microsoft GraphRAG. Hai đầu của đường liên hệ được xác định từ các tên nhận diện trong câu hỏi.

## Đánh giá trung thực

Audit đã có gồm 100 NOMINATES_CANDIDATE và 100 ELECTORAL_RIVAL. Mỗi loại khớp nguồn 100/100, cận dưới Wilson 95% khoảng 96,3%. Kết quả này chưa chứng minh NLP hay toàn đồ thị vượt 90%, và chưa đo recall của trình thu thập.

Hai sinh viên cần gán nhãn độc lập tập bài giữ riêng theo `evaluation/annotation_guidelines.md`, giải quyết bất đồng rồi lưu gold. Không đặt annotated=true khi chưa gán nhãn. Chạy:

```powershell
python evaluate.py --gold evaluation/gold.jsonl --pred evaluation/qwen_held_out.jsonl
```

Công cụ chấm raw, exact match tên/type thực thể và source/target/type/sign/year. Tập nhỏ chỉ đủ thăm dò. RAG cần chấm thêm faithfulness, đầy đủ bằng chứng, từ chối đúng và trích dẫn hỗ trợ từng nhận định.

## Cấu trúc

`dist/`: giao diện và snapshot. `expand_history.py`: ghép danh mục lịch sử từ `dist/historical-expansion.json` và `dist/battles.json` vào snapshot bằng ID ổn định, có thể chạy lại sau mỗi lần xuất Neo4j. `graph_core.py`: truy xuất và validation. `server.py`: HTTP/API model bridge. `analyze.py`: SNA. `collect_corpus.py`, `enrich_batch.py`, `evaluate.py`: corpus và đánh giá. `apply_reviewed.py`, `export_graph.py`: Neo4j. `test_graph.py`: kiểm tra giới hạn bước, đường đi ngược, thành phần rời và kiểm định bằng chứng.

## Nguồn

- Đồ án nền: https://github.com/binhdayne/MXH
- Model card: https://huggingface.co/Qwen/Qwen2.5-3B-Instruct
- Trọng số: https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF
- Runtime: https://github.com/ggml-org/llama.cpp
- Thuật toán: https://networkx.org/documentation/stable/reference/algorithms/index.html
- Ghi công Wikipedia: `NOTICE.md`, URL phiên bản trên bản ghi và `evaluation/sources.json`.

## Thu thập Wikipedia và tra cứu nội bộ

Chạy `python crawl_wikipedia.py` để tải lại các bài hạt giống và đối chiếu liên kết tiểu sử trong infobox. Kết quả ở `dist/wiki-crawl.json`. Sau đó chạy lần lượt `python expand_history.py`, `python analyze.py` và `node build_layout.cjs`. Cạnh chỉ huy lấy từ ô “Commanders and leaders”, cạnh tác giả từ ô “Author”. Đoạn mở đầu của bài được lưu trong hồ sơ kèm URL ghi công. Khi mở ứng dụng, phần tìm kiếm và hồ sơ đọc bản dữ liệu cục bộ.

## Minh chứng theo tiêu chí cuối kỳ

| Tiêu chí | Minh chứng trong Atlas |
|---|---|
| Thu thập Wikipedia | 52 bài hạt giống trong wiki-crawl.json cùng các bài tiểu sử liên kết. Corpus NLP riêng có 24 đoạn từ 4 bài, chia theo bài thành 12 đoạn phát triển và 12 đoạn giữ riêng. |
| Nhận dạng thực thể và quan hệ | Qwen2.5-3B-Instruct sinh đề xuất từ văn bản. graph_core.py kiểm tra kiểu thực thể, chiều quan hệ, dấu, năm và trích dẫn nguyên văn. Bảng Wikipedia được trích bằng bộ quy tắc riêng. |
| Chất lượng | evaluation/graph_sample.csv gồm 297 cạnh thuộc 37 loại cho hai người duyệt độc lập. evaluate.py đo precision, recall, F1 sau khi có nhãn chuẩn văn bản. Kết quả đối chiếu trước đây 200/200 chỉ áp dụng cho hai loại cạnh bầu cử. |
| Khoảng cách và thế giới nhỏ | 21 thành phần. Trong 44,57% cặp nút đến được nhau, khoảng cách trung bình là 3,000. Thành phần lớn nhất có 1.966 nút và trung bình 2,856 bước. Sigma so với đối chứng bảo toàn bậc là 1,049. Có 15/20 đối chứng phân cụm bằng hoặc cao hơn Atlas. |
| Xếp hạng, cộng đồng và hạt nhân | Bản phân tích gồm PageRank, PageRank cạnh dương và 58 cộng đồng Louvain, modularity 0,747. Hạt nhân mỗi cộng đồng chọn theo PageRank cao nhất trong nhóm. Hồ sơ hiển thị cả k-core. |
| Mô hình nhỏ và GraphRAG | Qwen2.5-3B-Instruct có 3,09 tỷ tham số. GraphStore truy xuất đường đi tối đa 4 bước, giữ ID và nguồn từng cạnh rồi cấp dữ kiện cho mô hình diễn giải. |
| Ứng dụng chân dung toàn cảnh | Hồ sơ hiển thị mạng lân cận, các chỉ số, dòng thời gian, trích dẫn và đường liên hệ 2–3 bước. Phạm vi danh sách đích phụ thuộc bộ lọc và giới hạn nút hiện dùng. |

**Kịch bản trình bày.** Mở *Nhật ký Anne Frank*, đặt *Số bước* bằng 3 rồi chọn *Amsterdam* trong *Đường liên hệ nhiều bước*. Đọc các cạnh theo chiều gốc: Anne Frank viết nhật ký, Anne Frank ẩn náu tại ngôi nhà và ngôi nhà nằm tại Amsterdam. Bấm *Bằng chứng* để kiểm tra từng bước. Xem số liệu toàn mạng trong `analysis.json`.

Ở lần chạy Qwen trên câu mở đầu bài Nhật ký Anne Frank, mô hình trả 8 bản ghi thực thể và đề xuất 2 cạnh. Bộ kiểm tra loại cả 2. Xem đầu vào, đầu ra thô và lý do tại `evaluation/qwen_wiki_diary.json`. Đây là ca kiểm tra chức năng, chưa dùng để ước lượng precision.

### Kiểm tra bổ sung

Ba câu lịch sử đã đối chiếu về tem phiếu ở Anh, sơ tán trẻ em và mốc kết thúc chiến tranh trả lời kèm nguồn Wikipedia qua localhost. Câu ngoài chủ đề tiếp tục qua bộ phân loại Qwen. Lượt chạy thăm dò cũ trên 3 đoạn giữ riêng có 14 đề xuất cạnh, 1 qua bộ kiểm tra cấu trúc. Tệp `evaluation/assistant_pilot_predictions.jsonl` lưu phản hồi gốc. Chỉ số precision, recall và F1 cần nhãn chuẩn. `evaluate.py` báo lỗi khi thiếu hoặc trùng kết quả của đoạn văn.
