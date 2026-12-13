import unittest

from places.junk import junk_reason


class JunkTest(unittest.TestCase):
    def test_addresses(self):
        for name in ("М. Львів, Проспект Шевченка, 9", "Б.хмельницького 17", "А. Мельника 20",
                     "Перфецького, 11", "Кульпарківська59", "мазепи 22", "Львів Водогінна 2",
                     "Львів Руданського", "Львів, Пл. Соборна,", "Львов Улица Староеврейская"):
            self.assertEqual(junk_reason(name, "cafe"), "address used as a name", name)

    def test_businesses(self):
        for name in ("Оренда, прокат посуду Львів \"Сервізант\"", "ROZETKA",
                     "Bakito Bakery equipment", "𝗧𝗘𝗫𝗡𝗜𝗖𝗢𝗙𝗙𝗘 - Ремонт кавоварок"):
            self.assertIsNotNone(junk_reason(name, "cafe"), name)

    def test_real_places_stay(self):
        for name in ("Квартира 35", "Добрий Друг 2", "Бібліотека 24", "Франка", "1001 Shisha",
                     "Львів'янка", "Львів Кальянна Димарня", "Амадеус вул. Катедральна",
                     "Полуничка - Львів, Городоцька, 120", "Пивний дім 1715"):
            self.assertIsNone(junk_reason(name, "cafe"), name)

    def test_university_is_only_junk_as_a_library(self):
        self.assertIsNotNone(junk_reason("Ukrainian Catholic University", "library"))
        self.assertIsNone(junk_reason("Lviv Craft Beer University", "bar"))


if __name__ == "__main__":
    unittest.main()
