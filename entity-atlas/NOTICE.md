# Dữ liệu và ghi công

Dữ liệu dẫn xuất từ Wikipedia tiếng Anh và tiếng Việt. Các URL phiên bản và SHA-256 của HTML gốc nằm trong corpus/paragraphs.jsonl và evaluation/sources.json. Các nguồn của lớp ngoại giao cũ được lưu trên từng cạnh trong dist/graph.json. Xem lịch sử trang tại URL nguồn để ghi công đầy đủ các tác giả Wikipedia.

Văn bản Wikipedia được cung cấp theo CC BY-SA và các điều kiện liên quan của Wikimedia: https://en.wikipedia.org/wiki/Wikipedia:Copyrights. Phần trích được làm sạch khoảng trắng và loại ký hiệu tài liệu tham khảo; bản ghi ghi rõ nội dung nguồn. Giữ ghi công và điều kiện tương thích khi phân phối lại văn bản dẫn xuất.

Các biểu đồ và phép phân tích do ứng dụng tạo từ snapshot dữ liệu. Kết quả Qwen là đề xuất máy sinh, cần đánh giá riêng trước khi sử dụng làm dữ kiện lịch sử.

Giao diện sử dụng CSS của [Tabler Core 1.4.0](https://github.com/tabler/tabler) theo giấy phép MIT. Bản sao giấy phép nằm trong `dist/vendor/tabler/LICENSE`.

Nội dung hồ sơ trong wiki-crawl.json và graph.json trích phần mở đầu của Wikipedia, đã chuẩn hóa khoảng trắng, bỏ chú thích và rút ngắn một số đoạn. Thuộc tính summary_url dẫn về bài của cộng đồng tác giả. Nội dung này được phân phối theo CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/).
