import type { DiseaseInfo } from "@/types/telemetry";

export const FALLBACK_DISEASE_INFO: Readonly<Record<string, DiseaseInfo | undefined>> = {
  "Leaf_Early Blight": {
    display_name_vi: "Bệnh đốm vòng (Cháy lá sớm)",
    part: "Lá",
    severity: "Cảnh báo",
    cause: "Nấm Alternaria solani",
    symptoms:
      "Đốm nâu sẫm đến đen trên lá già, có vòng đồng tâm như bia bắn và thường có quầng vàng bao quanh.",
    recommendation:
      "Tỉa bỏ lá bệnh ở tầng dưới, giữ tán lá thông thoáng và hạn chế tưới ướt lá buổi tối.",
  },
  Leaf_Healthy: {
    display_name_vi: "Lá cà chua khỏe mạnh",
    part: "Lá",
    severity: "Khỏe mạnh",
    cause: "Không có tác nhân gây bệnh",
    symptoms: "Phiến lá xanh đều, không có đốm hoại tử hay xoăn biến dạng.",
    recommendation: "Duy trì chế độ chăm sóc và theo dõi định kỳ.",
  },
  "Leaf_Late Blight": {
    display_name_vi: "Bệnh mốc sương (Cháy lá muộn)",
    part: "Lá",
    severity: "Nghiêm trọng",
    cause: "Nấm Phytophthora infestans",
    symptoms:
      "Vết bệnh úng nước màu xanh xám rồi chuyển nâu đen lan nhanh từ mép lá; ẩm độ cao có mốc trắng mặt dưới.",
    recommendation:
      "Loại bỏ ngay lá nhiễm nặng, hạ ẩm độ nhà kính và xử lý thuốc đặc trị mốc sương kịp thời.",
  },
  "Leaf_Leaf Miner": {
    display_name_vi: "Sâu vẽ bùa (Dòi đục lá)",
    part: "Lá",
    severity: "Cảnh báo",
    cause: "Ấu trùng ruồi đục lá Liriomyza spp.",
    symptoms:
      "Đường ngoằn ngoèo màu trắng bạc hoặc nâu nhạt trên mặt lá do ấu trùng ăn nhu mô.",
    recommendation:
      "Ngắt bỏ lá bị hại nặng, treo bẫy dính vàng và kiểm tra lưới chắn côn trùng.",
  },
  "Leaf_Leaf Mold": {
    display_name_vi: "Bệnh mốc lá (Mốc nhung)",
    part: "Lá",
    severity: "Cảnh báo",
    cause: "Nấm Passalora fulva",
    symptoms:
      "Mặt trên lá có mảng vàng nhạt; mặt dưới tương ứng có lớp mốc mịn màu ô-liu đến nâu tím.",
    recommendation: "Tăng thông gió nhà kính và giữ ẩm độ không khí dưới 85%.",
  },
  "Leaf_Mosaic Virus": {
    display_name_vi: "Bệnh khảm lá (Virus TMV/ToMV)",
    part: "Lá",
    severity: "Nghiêm trọng",
    cause: "Virus TMV / ToMV",
    symptoms:
      "Lá non loang lổ mảng xanh đậm xen xanh nhạt/vàng kiểu khảm, phiến lá nhăn và thu nhỏ.",
    recommendation:
      "Khử trùng dụng cụ cắt tỉa, cách ly cây nhiễm nặng để tránh lây cơ học.",
  },
  Leaf_Septoria: {
    display_name_vi: "Bệnh đốm lá Septoria",
    part: "Lá",
    severity: "Cảnh báo",
    cause: "Nấm Septoria lycopersici",
    symptoms:
      "Nhiều đốm tròn nhỏ 1–3 mm, tâm xám trắng, viền nâu sẫm; soi kỹ thấy chấm đen li ti ở tâm vết bệnh.",
    recommendation:
      "Tỉa bỏ lá già gần gốc, tránh bắn nước đất lên lá và phun chế phẩm trừ nấm phù hợp.",
  },
  "Leaf_Spider Mites": {
    display_name_vi: "Nhện đỏ hại lá",
    part: "Lá",
    severity: "Cảnh báo",
    cause: "Nhện đỏ Tetranychus urticae",
    symptoms:
      "Mặt trên lá lấm tấm chấm vàng trắng li ti như đầu kim; nặng hơn lá chuyển vàng đồng và có tơ mỏng.",
    recommendation:
      "Kiểm tra mặt dưới lá, tăng ẩm cục bộ vừa phải và xử lý thuốc đặc trị nhện.",
  },
  "Leaf_Yellow Leaf Curl Virus": {
    display_name_vi: "Bệnh xoăn vàng lá (TYLCV)",
    part: "Lá",
    severity: "Nghiêm trọng",
    cause: "Virus TYLCV (bọ phấn trắng truyền)",
    symptoms:
      "Lá non cuốn cong lên trên, mép lá vàng rõ, ngọn cây chùn lại.",
    recommendation:
      "Diệt bọ phấn trắng bằng bẫy dính vàng, lưới chắn côn trùng và cách ly cây bệnh sớm.",
  },
  Fruit_Anthracnose: {
    display_name_vi: "Bệnh thán thư trên quả",
    part: "Quả",
    severity: "Cảnh báo",
    cause: "Nấm Colletotrichum spp.",
    symptoms:
      "Đốm tròn hơi lõm xuống trên vỏ quả chín, úng nước, tâm sẫm màu và có thể có vòng đồng tâm.",
    recommendation:
      "Thu gom tiêu hủy quả nhiễm bệnh, tránh trầy xước vỏ quả và giảm ẩm độ.",
  },
  Fruit_Bacterial_Spot: {
    display_name_vi: "Bệnh đốm vi khuẩn trên quả",
    part: "Quả",
    severity: "Cảnh báo",
    cause: "Vi khuẩn Xanthomonas spp.",
    symptoms:
      "Đốm nhỏ nổi gờ nhẹ màu nâu đen sần sùi trên vỏ quả, xung quanh thường có viền úng nước.",
    recommendation:
      "Loại bỏ quả bệnh, hạn chế phun sương trực tiếp lên quả và vệ sinh dụng cụ thu hái.",
  },
  "Fruit_Blossom end rot": {
    display_name_vi: "Bệnh thối đít quả",
    part: "Quả",
    severity: "Cảnh báo",
    cause: "Rối loạn sinh lý (thiếu Canxi / tưới nước thất thường)",
    symptoms:
      "Mảng úng nước màu nâu sẫm đến đen, lõm vào ở phần đáy (núm dưới) quả cà chua.",
    recommendation:
      "Ổn định độ ẩm giá thể và bổ sung phân bón chứa Canxi kịp thời.",
  },
  "Fruit_Healthy Tomato": {
    display_name_vi: "Quả cà chua khỏe mạnh",
    part: "Quả",
    severity: "Khỏe mạnh",
    cause: "Không có tác nhân gây bệnh",
    symptoms: "Vỏ quả căng mịn, màu đồng đều, không có đốm lõm hay vết thối.",
    recommendation: "Duy trì chế độ tưới và dinh dưỡng ổn định.",
  },
  "Fruit_Spotted wilt Virus": {
    display_name_vi: "Bệnh héo đốm (Virus TSWV)",
    part: "Quả",
    severity: "Nghiêm trọng",
    cause: "Tomato Spotted Wilt Virus (bọ trĩ truyền)",
    symptoms:
      "Vòng tròn đồng tâm hoặc đốm loang vàng, cam, nâu đồng làm quả chín không đều.",
    recommendation:
      "Kiểm soát bọ trĩ bằng bẫy dính xanh/vàng và loại bỏ cây nhiễm nặng.",
  },
};
