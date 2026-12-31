/*
 * TOÀN BỘ LỜI THƯ NẰM Ở ĐÂY. Muốn sửa chữ nào, sửa ngay trong tệp này.
 * Mỗi dòng trong dấu nháy là một đoạn văn.
 */

/** Tên bạn, dùng để ký cuối thư và ghi ngoài phong bì. Để trống thì thư ký "Bạn của bạn". */
export const NGUOI_GUI = 'Đạt VIP PRO';

/** Chữ ký cuối thư. Để trống thì ký bằng NGUOI_GUI. */
export const CHU_KY = 'Đạt VJP PRO';

export const TRANG_1 = [
  'Vậy là một năm nữa sắp qua rồi nhỉ...',
  'Mình định nhắn một câu chúc ngắn thôi. Kiểu chép ở đâu đó, thêm cái pháo hoa là xong. Nhưng gõ được nửa câu thì thấy kỳ kỳ, nên xóa đi, ngồi viết hẳn một lá thư. Mình gửi cho mấy người mình quý, trong đó có bạn.',
  'Cuối năm lạ lắm. Cả năm chạy như bị ai đuổi, đến mấy ngày này tự nhiên ai cũng chậm lại một chút. Đường vẫn đông, việc vẫn còn, mà lòng thì cứ nghĩ về người này người kia.',
  'Có những điều bình thường ngày chẳng nói. Không phải vì không muốn, chỉ là cứ nghĩ thôi để hôm khác.',
  'Thì hôm khác là hôm nay đây.',
  '(Nếu thư đến tay bạn khi đã sang năm mới thì cũng không sao. Thư tay vốn hay đến muộn mà.)',
];

/** Khi thư tự cuộn: những câu bắt đầu bằng chữ này được ngừng lại lâu hơn, tính bằng giây. */
export const LANG_LAI: Record<string, number> = {
  'Vậy là một năm nữa': 0.8,
  'Thì hôm khác là hôm nay': 1.8,
  'Nếu có, mình chỉ muốn bảo': 2,
  'Uống một ngụm nước đi': 3.5,
  'Còn lúc nào bạn thấy bản thân': 1.2,
  'Và chúc bạn được bắt đầu lại': 2,
  'Bảy lời chúc': 1.5,
  'Mình viết dài vậy': 1.8,
};

export const HOI_THAM = {
  hoi: 'Dạo này bạn có ổn không?',
  dan: 'Hỏi thật đấy, không phải hỏi cho có. Bạn chạm vào một câu nhé. Mình không biết bạn chọn gì đâu, chỉ có bạn với tờ giấy này biết thôi.',
  traLoi: [
    { chon: 'Mình ổn', dap: 'Nghe vậy là mừng rồi. Ổn cũng là chuyện đáng ăn mừng đấy, dù chẳng ai đốt pháo hoa cho nó cả. Giữ lấy nhé, dư thì chia cho người bên cạnh một ít.' },
    { chon: 'Cũng tạm', dap: 'Ừ, "cũng tạm" chắc là câu trả lời của nửa thế giới. Tạm thì cứ tạm, không cần vội thành tuyệt vời. Có những năm chỉ cần đi qua được là đủ rồi.' },
    { chon: 'Thật ra hơi mệt', dap: 'Cảm ơn bạn đã nói thật, dù chỉ là với một tờ giấy. Mệt thì nghỉ một chút, chẳng ai trừ điểm đâu. Hôm nào ngủ sớm được thì ngủ sớm một hôm, việc gì cũng để mai. Còn nếu cần người nghe, cứ nhắn mình, không cần mở đầu cho khéo đâu.' },
  ],
};

export const TRANG_3 = [
  'Năm vừa rồi có điều gì làm bạn vui không?',
  'Không cần to tát đâu. Một quán ngon tình cờ tìm được, một bài hát nghe đi nghe lại, một hôm mưa to mà không phải ra đường. Người ta hay đếm những việc lớn, chứ thứ nuôi mình qua ngày toàn là chuyện nhỏ.',
  'Chắc cũng có những ngày bạn mệt. Những ngày ở chỗ đông người thì vẫn cười nói, về đến nhà lại ngồi yên một lúc lâu mới bật đèn.',
  'Nếu có, mình chỉ muốn bảo: qua được hôm đó là giỏi rồi.',
];

export const TRANG_4 = [
  'Còn chuyện gì bạn vẫn đang cố cho xong không?',
  'Xong rồi thì chúc mừng nhé. Chưa xong thì nó sang năm cùng bạn thôi. Ngày 1 tháng 1 đâu có ai đi kiểm tra bài tập.',
  'À, còn chuyện này nữa. Ăn uống cho tử tế vào. Cà phê không phải là bữa sáng, trà sữa cũng không phải là bữa tối.',
  'Uống một ngụm nước đi, ngay bây giờ cũng được. Thư không chạy mất đâu.',
];

/** Mỗi đoạn có một khoảng trời riêng. */
export const MUON_NOI = [
  'Có những người không cần gặp thường xuyên, mà nghĩ đến là thấy yên tâm. Với mình, bạn là một người như thế.',
  'Cảm ơn bạn vì đã có mặt. Có khi bạn chẳng nhớ đã làm gì đâu. Nhưng một câu hỏi thăm đúng lúc, một lần chịu ngồi nghe, người nhận thường nhớ lâu lắm.',
  'Mình thì thấy tin nhắn là trả lời liền, nên bạn đừng ngại nhắn trước nhé. Không cần có chuyện gì mới nhắn. Gửi mỗi tấm ảnh con mèo gặp ngoài đường cũng tính là hỏi thăm rồi.',
  'Năm sau bạn có giỏi hơn, giàu hơn hay không thì mình vẫn quý bạn y như bây giờ. Mà bây giờ là quý nhiều lắm rồi đấy.',
  'Còn lúc nào bạn thấy bản thân chẳng có gì đáng mến, cứ hỏi bạn bè. Tụi mình nhớ giúp cho.',
];

export const LOI_CHUC_DAN = 'Giờ đến phần chúc. Mình chúc hơi dài, bạn chịu khó nghe nha.';

/** Đúng bảy đoạn: mỗi đoạn thắp một ngôi sao, nối lại thành hình lá thư. */
export const LOI_CHUC = [
  'Trước hết, chúc bạn khỏe. Khỏe để ăn món mình thích, đi chỗ mình muốn, và ngủ một mạch tới sáng. Rồi chúc bạn bình an, kiểu bình an mà tối nằm xuống không phải nghĩ xem mai có chuyện gì.',
  'Chúc nhà bạn, dù đông hay ít người, có nhiều bữa cơm ngồi lâu hơn thường lệ. Người lớn bớt lo, người nhỏ bớt cãi, và món bạn thích luôn được để phần.',
  'Chúc bạn có những người bạn mà gặp nhau không cần nghĩ xem nói gì. Mình xin đăng ký một chỗ trong số đó.',
  'Đi làm thì chúc bạn được trả công xứng đáng và được về đúng giờ. Đi học thì chúc đề ra trúng phần đã ôn. Còn đang ở giữa hai chặng thì chúc bạn sớm gặp chỗ hợp, và trong lúc chờ vẫn ăn ngon ngủ được.',
  'Chuyện tình cảm thì mình không dám hỏi nhiều. Có người thương rồi, chúc hai bạn thương nhau cả những hôm cáu kỉnh. Đang một mình thì chúc bạn một mình mà vui, và không bị ai hỏi "bao giờ" giữa bữa cơm.',
  'Nếu có một điều bạn mơ từ lâu mà chưa dám kể với ai, chúc năm tới bạn làm thử một chút. Một chút thôi cũng tính.',
  'Và chúc bạn được bắt đầu lại, bao nhiêu lần cũng được, không cần chờ đến đầu năm. Rồi một hôm nào đó rất bình thường, bạn chợt thấy: à, hóa ra mình đang hạnh phúc.',
];
export const LOI_CHUC_KET = 'Bảy lời chúc, nối lại vừa đúng một lá thư.';

export const NAM_MOI = {
  dan: 'Đến đoạn này thì phải có pháo hoa chứ.',
  phu: 'Ngoài kia có thể đã giao thừa, hoặc chưa. Ở trong thư này, mình bắn trước cho bạn một ít.',
  chuc: 'Chúc mừng năm mới!',
  ket: 'Mong năm nay thương bạn nhiều hơn một chút.',
};

export const KET_THU = [
  'Cảm ơn vì đã dành chút thời gian đọc những dòng này.',
  'Mình viết dài vậy, thật ra chỉ để nói là có người đang nghĩ đến bạn.',
  'Hy vọng năm mới sẽ đối xử thật dịu dàng với bạn.',
  'Chúc bạn luôn bình an. Hẹn gặp bạn trong những ngày tháng thật đẹp của năm 2027 nhé!',
];
export const TAI_BUT = [
  'T.B. Thư này không cần hồi âm. Nhưng nếu bạn nhắn lại một câu, mình sẽ vui cả ngày.',
  'T.B. lần nữa: Mấy hôm đầu tháng Một, lỡ tay viết nhầm thành 2026 thì yên tâm, ai cũng vậy cả :))))',
];
