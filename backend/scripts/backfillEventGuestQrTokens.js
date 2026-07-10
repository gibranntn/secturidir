"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = __importDefault(require("crypto"));
const db_1 = __importDefault(require("../src/config/db"));
function main() {
    return __awaiter(this, void 0, void 0, function* () {
        const guests = yield db_1.default.eventGuest.findMany({
            where: {
                OR: [
                    { qrToken: null },
                    { qrToken: '' }
                ]
            },
            select: { id: true }
        });
        if (guests.length === 0) {
            console.log('No hay invitados pendientes de qrToken.');
            return;
        }
        for (const guest of guests) {
            yield db_1.default.eventGuest.update({
                where: { id: guest.id },
                data: {
                    qrToken: crypto_1.default.randomUUID().replace(/-/g, '')
                }
            });
        }
        console.log(`Se actualizaron ${guests.length} invitados con qrToken.`);
    });
}
main()
    .catch((error) => {
    console.error('Error backfilling qrToken:', error);
    process.exit(1);
})
    .finally(() => __awaiter(void 0, void 0, void 0, function* () {
    yield db_1.default.$disconnect();
}));
