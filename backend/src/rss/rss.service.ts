import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';
import { Parser } from 'xml2js';
import { RSS_FEED_URL } from '../config/rss.config';
import { PrismaService } from '../config/prisma.service';
import { ParsedRssItem, RssItem, RssResult } from '../types/rss.types';
import { FailedListingService } from '../config/failed-listing.service';

@Injectable()
export class RssService {
  private readonly logger = new Logger(RssService.name);
  private readonly RSS_BASE_URL =
    'https://www.ss.lv/lv/real-estate/flats/riga/';

  public readonly AVAILABLE_DISTRICTS = [
    { value: 'all', label: 'Visi' },
    { value: 'centre', label: 'Centrs' },
    { value: 'agenskalns', label: 'Āgenskalns' },
    { value: 'aplokciems', label: 'Aplokciems' },
    { value: 'bergi', label: 'Berģi' },
    { value: 'bierini', label: 'Bieriņi' },
    { value: 'bolderaya', label: 'Bolderāja' },
    { value: 'breksi', label: 'Brekši' },
    { value: 'bukulti', label: 'Bukulti' },
    { value: 'chiekurkalns', label: 'Čiekurkalns' },
    { value: 'darzciems', label: 'Dārzciems' },
    { value: 'darzini', label: 'Dārziņi' },
    { value: 'daugavgriva', label: 'Daugavgrīva' },
    { value: 'dreilini', label: 'Dreiliņi' },
    { value: 'dzeguzhkalns', label: 'Dzegužkalns (Dzirciems)' },
    { value: 'grizinkalns', label: 'Grīziņkalns' },
    { value: 'ilguciems', label: 'Iļģuciems' },
    { value: 'imanta', label: 'Imanta' },
    { value: 'janjavarti', label: 'Jāņavārti' },
    { value: 'jaunciems', label: 'Jaunciems' },
    { value: 'jaunmilgravis', label: 'Jaunmīlgrāvis' },
    { value: 'yugla', label: 'Jugla' },
    { value: 'katlakalns', label: 'Katlakalns' },
    { value: 'kengarags', label: 'Ķengarags' },
    { value: 'kipsala', label: 'Ķīpsala' },
    { value: 'kleisti', label: 'Kleisti' },
    { value: 'kliversala', label: 'Klīversala' },
    { value: 'krasta-st-area', label: 'Krasta r-ns' },
    { value: 'kundzinsala', label: 'Kundziņsala' },
    { value: 'maskavas-priekshpilseta', label: 'Latgales priekšpilsēta' },
    { value: 'lucavsala', label: 'Lucavsala' },
    { value: 'mangali', label: 'Mangaļi' },
    { value: 'mangalsala', label: 'Mangaļsala' },
    { value: 'mezhapark', label: 'Mežaparks' },
    { value: 'mezhciems', label: 'Mežciems' },
    { value: 'plyavnieki', label: 'Pļavnieki' },
    { value: 'purvciems', label: 'Purvciems' },
    { value: 'rumbula', label: 'Rumbula' },
    { value: 'shampeteris-pleskodale', label: 'Šampēteris-Pleskodāle' },
    { value: 'sarkandaugava', label: 'Sarkandaugava' },
    { value: 'shkirotava', label: 'Šķirotava' },
    { value: 'teika', label: 'Teika' },
    { value: 'tornjakalns', label: 'Torņakalns' },
    { value: 'trisciems', label: 'Trīsciems' },
    { value: 'vecaki', label: 'Vecāķi' },
    { value: 'vecdaugava', label: 'Vecdaugava' },
    { value: 'vecmilgravis', label: 'Vecmīlgrāvis' },
    { value: 'vecriga', label: 'Vecrīga' },
    { value: 'voleri', label: 'Voleri' },
    { value: 'zakusala', label: 'Zaķusala' },
    { value: 'zasulauks', label: 'Zasulauks' },
    { value: 'ziepniekkalns', label: 'Ziepniekkalns' },
    { value: 'zolitude', label: 'Zolitūde' },
    { value: 'vef', label: 'VEF' },
    { value: 'other', label: 'Cits' },
  ];

  constructor(
    private readonly prisma: PrismaService,
    private readonly failedListingService: FailedListingService,
  ) {}

  /**
   * Fetch RSS items from the default feed URL
   */
  async fetchRssItems(): Promise<RssItem[]> {
    return this.fetchRssFeed(RSS_FEED_URL);
  }

  /**
   * Fetch RSS items for a specific district
   * @param district - District value (e.g., 'centre', 'agenskalns')
   * @param priceMin - Minimum price filter (optional)
   * @param priceMax - Maximum price filter (optional)
   * @param roomsMin - Minimum rooms filter (optional)
   * @param roomsMax - Maximum rooms filter (optional)
   */
  async fetchRssItemsByDistrict(
    district: string,
    priceMin?: number,
    priceMax?: number,
    roomsMin?: number,
    roomsMax?: number,
  ): Promise<RssItem[]> {
    const normalizedDistrict = district.trim().toLowerCase();
    let url =
      normalizedDistrict === 'all'
        ? `${this.RSS_BASE_URL}rss/`
        : `${this.RSS_BASE_URL}${normalizedDistrict}/rss/`;

    const params = new URLSearchParams();
    if (priceMin) params.append('topt[8][min]', priceMin.toString());
    if (priceMax) params.append('topt[8][max]', priceMax.toString());
    if (roomsMin) params.append('topt[1][min]', roomsMin.toString());
    if (roomsMax) params.append('topt[1][max]', roomsMax.toString());

    const queryString = params.toString();
    if (queryString) {
      url += `?${queryString}`;
    }

    return this.fetchRssFeed(url);
  }

  /**
   * Fetch RSS feed from the specified URL
   * @param url - The RSS feed URL
   */
  private async fetchRssFeed(url: string): Promise<RssItem[]> {
    try {
      this.logger.log(`Fetching RSS feed from: ${url}`);
      const response = await axios.get<string>(url, {
        timeout: 10000,
      });
      const data = response.data;

      try {
        const parser = new Parser({ mergeAttrs: true });
        const parsedResult = (await parser.parseStringPromise(
          data,
        )) as RssResult;

        if (!parsedResult?.rss?.channel?.[0]?.item) {
          this.logger.error('Invalid RSS feed structure');
          return [];
        }

        const items = parsedResult.rss.channel[0].item || [];
        return items;
      } catch (parseError: unknown) {
        const errorMessage =
          parseError instanceof Error ? parseError.message : String(parseError);
        this.logger.error(`Failed to parse RSS feed data: ${errorMessage}`);
        return [];
      }
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Failed to fetch RSS feed: ${errorMessage}`);
      return [];
    }
  }

  /**
   * Parse a single RSS item to extract needed fields:
   * - listing ID (from link)
   * - title
   * - price (€)
   * - price per m²
   * - rooms
   * - area (m²)
   * - floor
   * - district (Pagasts)
   * - pubDate
   * - listing link
   */
  parseRssItem(item: RssItem): ParsedRssItem {
    try {
      const linkArray = item.link || [''];
      const link = linkArray[0] || '';
      const districtFromLink = this.extractDistrictFromLink(link);

      const idMatch = link.match(/\/(\w+)\.html$/);
      const id = idMatch ? idMatch[1] : link;

      const titleArray = item.title || [''];
      const title = titleArray[0] || '';

      const descriptionArray = item.description || [''];
      const description = descriptionArray[0] || '';

      const pubDateArray = item.pubDate || [''];
      const pubDateStr = pubDateArray[0] || '';
      const pubDate = pubDateStr ? new Date(pubDateStr) : new Date();

      let priceValue: number | undefined;
      let pricePerM2: number | undefined;
      let rooms: number | undefined;
      let area: number | undefined;
      let floor: string | undefined;
      let district: string | undefined = districtFromLink;
      let price: string | undefined;

      const htmlToText = (html: string): string => {
        return html
          .replace(/<br\s*\/?>/gi, '\n')
          .replace(/<\/?[^>]+>/g, '')
          .replace(/&nbsp;/gi, ' ')
          .split('\n')
          .map((line) => line.replace(/\s+/g, ' ').trim())
          .filter(Boolean)
          .join('\n');
      };

      const extractField = (regex: RegExp): string | undefined => {
        const match = description.match(regex);
        if (!match || !match[1]) {
          return undefined;
        }
        const value = htmlToText(match[1]);
        return value || undefined;
      };

      const parseFlexibleNumber = (value: string): number | undefined => {
        const normalized = value.replace(/[^\d.,-]/g, '');
        if (!normalized) return undefined;

        const thousandsByComma = /^\d{1,3}(,\d{3})+$/.test(normalized);
        const thousandsByDot = /^\d{1,3}(\.\d{3})+$/.test(normalized);

        let numeric = normalized;
        if (thousandsByComma) {
          numeric = normalized.replace(/,/g, '');
        } else if (thousandsByDot) {
          numeric = normalized.replace(/\./g, '');
        } else {
          numeric = normalized.replace(/,/g, '.');
        }

        const parsed = parseFloat(numeric);
        return isNaN(parsed) ? undefined : parsed;
      };

      const parseIntegerFromText = (value: string): number | undefined => {
        const digits = value.replace(/\D+/g, '');
        if (!digits) {
          return undefined;
        }
        const parsed = parseInt(digits, 10);
        return isNaN(parsed) ? undefined : parsed;
      };

      price = extractField(/Cena:\s*([\s\S]*?)<br\s*\/?>/i) || '';
      priceValue = price ? parseIntegerFromText(price) : undefined;

      const pricePerM2Raw = extractField(
        /<br\s*\/?>\s*:\s*([\s\S]*?)<br\s*\/?>\s*Cena:/i,
      );
      if (pricePerM2Raw) {
        const parsedPricePerM2 = parseFlexibleNumber(pricePerM2Raw);
        if (parsedPricePerM2 !== undefined) {
          pricePerM2 = Math.round(parsedPricePerM2);
        }
      }

      const districtRaw = extractField(/Pagasts:\s*([\s\S]*?)<br\s*\/?>/i);
      if (districtRaw && !district) {
        district = districtRaw.split('\n')[0]?.trim();
      }

      const roomsRaw = extractField(/Ist\.\s*:\s*([\s\S]*?)<br\s*\/?>/i);
      if (roomsRaw && !/citi/i.test(roomsRaw)) {
        const parsedRooms = parseFlexibleNumber(roomsRaw);
        if (parsedRooms !== undefined) {
          rooms = parsedRooms;
        }
      }

      const areaRaw = extractField(/m(?:²|2)\s*:\s*([\s\S]*?)<br\s*\/?>/i);
      if (areaRaw) {
        const parsedArea = parseFlexibleNumber(areaRaw);
        if (parsedArea !== undefined) {
          area = Math.round(parsedArea);
        }
      }

      floor = extractField(/Stāvs:\s*([\s\S]*?)<br\s*\/?>/i);

      return {
        id,
        title,
        price: price || '',
        priceValue,
        pricePerM2,
        district,
        rooms,
        area,
        floor,
        category: 'flats',
        link,
        pubDate,
      };
    } catch (error: unknown) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      this.logger.error(`Error parsing RSS item: ${errorMessage}`);

      this.failedListingService
        .logFailedListing({
          link: item.link?.[0] || 'unknown',
          title: item.title?.[0] || 'unknown',
          error: `RSS parsing error: ${errorMessage}`,
          rawData: JSON.stringify(item),
          failureType: 'PARSING_ERROR',
        })
        .catch((err) => {
          this.logger.error(
            `Failed to log parsing error: ${err instanceof Error ? err.message : String(err)}`,
          );
        });

      return {
        id: `error-${Date.now()}`,
        title: item.title?.[0] || 'Parsing Error',
        price: '',
        link: item.link?.[0] || '',
        category: 'flats',
        pubDate: new Date(),
      };
    }
  }

  private extractDistrictFromLink(link: string): string | undefined {
    const match = link.match(/\/real-estate\/flats\/riga\/([^/]+)\//i);
    const slug = match?.[1] ? decodeURIComponent(match[1]).toLowerCase() : '';

    if (!slug) {
      return undefined;
    }

    const knownDistrict = this.AVAILABLE_DISTRICTS.find(
      (district) => district.value === slug,
    );

    if (knownDistrict) {
      return knownDistrict.label;
    }

    if (slug === 'center') {
      return 'Centrs';
    }

    return slug.replace(/-/g, ' ');
  }

  /**
   * Store a parsed listing in the database
   */
  async storeListings(items: RssItem[]): Promise<number> {
    let storedCount = 0;

    for (const item of items) {
      const parsed = this.parseRssItem(item);

      if (parsed.id.startsWith('error-')) {
        continue;
      }

      try {
        const listingData = {
          title: parsed.title,
          price: parsed.price,
          priceValue: parsed.priceValue,
          pricePerM2: parsed.pricePerM2,
          district: parsed.district,
          rooms: parsed.rooms,
          area: parsed.area,
          floor: parsed.floor,
          category: parsed.category,
          link: parsed.link,
          pubDate: parsed.pubDate,
        };

        await this.prisma.listing.upsert({
          where: { id: parsed.id },
          create: {
            id: parsed.id,
            ...listingData,
          },
          update: listingData,
        });
        storedCount++;
      } catch (error: unknown) {
        const errorMessage =
          error instanceof Error ? error.message : String(error);
        this.logger.error(
          `Failed to store listing ${parsed.id}: ${errorMessage}`,
        );

        this.failedListingService
          .logFailedListing({
            listingId: parsed.id,
            title: parsed.title,
            link: parsed.link,
            error: `Database storage error: ${errorMessage}`,
            failureType: 'INVALID_DATA',
            additionalInfo: { parsed },
          })
          .catch((err) => {
            this.logger.error(
              `Failed to log database error: ${err instanceof Error ? err.message : String(err)}`,
            );
          });
      }
    }

    return storedCount;
  }
}
